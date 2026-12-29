#!/bin/zsh
cd "$(dirname "$0")"; ~/Desktop/ShowMe-explore/node_modules/.bin/electron render.js "$1" 2>&1 | grep -v -iE "gpu_|DevTools|Insecure|webSecurity|Electron Security|^$|This renderer|for more info|once the app|%c" | tail -${2:-14}
