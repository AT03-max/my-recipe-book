# My recipe book: setup guide

You need three free accounts: **Supabase** (recipes, photos and sign-in), **GitHub** (keeps the code) and **Vercel** (puts it online). Button names on these sites change now and then, so look for the closest match.

First, unzip `my-recipe-book.zip` on your computer.

## Part 1: Supabase

1. Go to supabase.com, create an account, then create a **New project**. Choose a region in Europe. Save the database password it asks for in your password manager. You won't need it for this setup.
2. **Create the people who can sign in.** Open **Authentication > Users > Add user > Create new user**. Enter your email and a password, and tick **Auto confirm user**. Do the same for each person who may add recipes. They can change their password later in the app.
3. **Stop strangers from signing up.** Open **Authentication > Sign In / Providers** and turn off **Allow new users to sign up**. Save.
4. **Create the book.** Open `supabase-setup.sql` in a text editor. Near the top, replace `you@example.com` and `friend@example.com` with the emails from step 2. For more people, add more lines like those, with a comma after each one except the last.
5. In Supabase, open **SQL Editor**, paste the whole file and press **Run**. If it warns about destructive operations, that is expected: the script replaces its own access rules. It should finish with "Success".
6. **Copy two values** for Part 3:
   - the **Project URL**, which looks like `https://abcdefgh.supabase.co` (use the **Connect** button, or **Settings > Data API**)
   - the **Publishable key**, which starts with `sb_publishable_` (**Settings > API Keys**)

Never use a key that starts with `sb_secret_`. It gives full control of your data.

## Part 2: GitHub

1. Go to github.com, create an account, then create a **New repository**. Name it `my-recipe-book` and choose **Private**.
2. On the new repository's page, choose **uploading an existing file**.
3. Open the unzipped folder, select everything **inside** it, and drag it onto the page. Include the `api` and `public` folders. Press **Commit changes**.

## Part 3: Vercel

1. Go to vercel.com and sign up with your GitHub account, on the free **Hobby** plan.
2. Choose **Add New > Project** and import `my-recipe-book`. Leave the build settings as they are.
3. Open **Environment Variables** and add these two:

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | your Project URL |
   | `SUPABASE_PUBLISHABLE_KEY` | your Publishable key |

4. Press **Deploy**. Vercel gives you an address such as `my-recipe-book.vercel.app`. That's the link to share.

## Check that it works

1. Open the link in a private window. You should see the chocolate cake, with no box for adding recipes.
2. Press **Sign in** and use your email and password. The box should appear.
3. Add a recipe from a link, then open it in the private window again to see it.

## Good to know

- **Adding someone later:** create their user as in Part 1, step 2. Then open **Table Editor > editors** and insert a row with the same email. Someone with a user but no row there can keep favourites but can't change recipes.
- **Forgotten password:** in Supabase, delete that person's user and create it again. Their favourites are lost, but no recipes are.
- **Changing the design or code:** change the file on GitHub. Vercel updates the site by itself.
- **If the recipes stop loading:** Supabase pauses free projects after about a week without enough activity. The app checks in once a day to help prevent this. If it still happens, open your project in Supabase and choose **Restore** or **Resume**.
- **Backups:** the free plan may not include any. Now and then, open **Table Editor > recipes** and export it as CSV.
- **Privacy:** anyone with the link can see the recipes, notes and dish photos. Search engines are asked not to list the site. Original screenshots are only shown to people who can edit.

## What runs where

Only the `public` folder and the three small `api` programs can be reached from the web. The setup files stay private.

- `public/index.html`: the page, the drawings and cooking mode
- `public/parse.js`: turns text and recipe pages into recipes, using plain rules
- `public/book.js`: the connection to Supabase
- `api/`: opens recipe links, passes the two settings to the page, and does the daily check-in
- `supabase-setup.sql`: the tables, access rules and your current recipe
- `public/vendor/supabase.js`: Supabase's own library
- The screenshot reader (Tesseract) and the fonts are downloaded from public servers when needed. Screenshots are read on your own device.
