№# Flatpak build works# AUR (Arch Linux)

`packaging/arch/` holds the AUR package `mdview-bin`: it downloads the `.deb` of a release and
installs it byte for byte (the binary, the icons, the desktop entry, the MIME registration and the
licence text all live inside the deb already).

The package was written on Pop!_OS and has **not** been run through `makepkg` on a real Arch
system yet; the first `git push` to the AUR is the moment Arch users can try it.

## Publish a new package (once)

1. Create an account on [aur.archlinux.org](https://aur.archlinux.org) and add an SSH public key
   in the account settings.
2. Clone the (still empty) package repository:
   `git clone ssh://aur@aur.archlinux.org/mdview-bin.git`
3. Copy `packaging/arch/PKGBUILD` and `packaging/arch/.SRCINFO` into the clone, then:

   ```bash
   git add PKGBUILD .SRCINFO
   git commit -m "mdview-bin 0.4.1"
   git push
   ```

That is the whole submission: the AUR has no review queue, the package page appears immediately.

## Update for a release

1. In `packaging/arch/PKGBUILD`: bump `pkgver`, refresh `sha256sums_x86_64` (the checksum is the
   `.deb.sha256` printed by the release script).
2. Regenerate `.SRCINFO`: on any Arch machine or container, `makepkg --printsrcinfo > .SRCINFO`
   (or edit the few lines by hand — version, provides, source, checksum).
3. Commit and push to the AUR clone.

## Notes

- `provides=(mdview=…)`, `conflicts=(mdview)`: an `mdview` source package, if it ever appears,
  cannot be installed alongside this one.
- `webkit2gtk-4.1` and `gtk3` are the Tauri runtime libraries on Arch. `shared-mime-info` owns
  the MIME hook; the icon cache is updated by the hook from `gtk-update-icon-cache`, which
  `gtk3` pulls in; `hicolor-icon-theme` provides the icon theme directory itself.
- After install, `.md`/`.mdx` double-click opens mdview once it is picked in the file manager's
  **Open with** list.
