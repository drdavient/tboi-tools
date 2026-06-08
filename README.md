# tboi-tools

Small tools for The Binding of Isaac workflows.

This repository is a parent repo that tracks each tool as a Git submodule.

## Tools

- `secret-finder`: standalone browser app for mapping floors and ranking Secret Room, Super Secret Room, and Ultra Secret Room candidates.
- `wiki-linker`: userscript that links item titles on TBOI reference sites to matching wiki.gg pages.

## License

Code in this parent repository is MIT licensed. Each tool submodule has its
own MIT license file.

The Binding of Isaac names, trademarks, game art, and IP remain owned by
Edmund McMillen and Nicalis, Inc., as applicable. Credited third-party visual
assets belong to their respective owners. This is an unofficial fan tool
collection and is not affiliated with or endorsed by Edmund McMillen, Nicalis,
Inc., Steam, Wallpaperflare, wiki.gg, tboi.com, Platinum God, or IsaacGuru.

## Clone

```bash
git clone --recurse-submodules <tboi-tools-repo-url>
```

If you already cloned without submodules:

```bash
git submodule update --init --recursive
```

## GitHub Setup

Create three GitHub repositories under the same account or organization:

- `tboi-tools`
- `secret-finder`
- `wiki-linker`

Then add remotes in each local repo and push:

```bash
git remote add origin <tboi-tools-url>
git push -u origin main

cd secret-finder
git remote add origin <secret-finder-url>
git push -u origin main

cd ../wiki-linker
git remote add origin <wiki-linker-url>
git push -u origin main
```
