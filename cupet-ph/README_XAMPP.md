Deploying to XAMPP (local testing)

This project can be served by XAMPP (Apache + MySQL). The repository includes a small PowerShell script to copy the project into XAMPP's `htdocs` folder.

Before you begin
- Install XAMPP and ensure the installation path is `C:\xampp` (default). If you installed XAMPP elsewhere, edit `scripts/deploy-to-xampp.ps1` and change `$dest` accordingly.
- Make sure you run PowerShell as Administrator if required to write to `C:\xampp\htdocs`.

How to deploy (PowerShell)
1. Open PowerShell as Administrator.
2. From your project directory run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force
cd "C:\Users\shiro\OneDrive\Documents\Database Projects\Pet Adoption Website"
.
\scripts\deploy-to-xampp.ps1
```

3. Start XAMPP's Apache and MySQL (open XAMPP Control Panel and click Start for Apache and MySQL).
4. Open the site in your browser:

```
http://localhost/cupet-ph/index.html
```

Notes & safety
- The script uses `robocopy` to copy files. It will overwrite files in the destination if present.
- If you want a dry-run first, you can run a manual `robocopy` with `/L` to list operations without copying.
- After importing `db/init.sql` via phpMyAdmin (http://localhost/phpmyadmin), you should be able to sign up and log in.

If your XAMPP is installed at a different location, update `scripts/deploy-to-xampp.ps1`'s `$dest` variable accordingly.
