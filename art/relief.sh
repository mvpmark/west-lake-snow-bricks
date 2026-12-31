#!/bin/sh
# Zig 0.14.1 with its bundled clang and wasm-ld. Override ZIG if it isn't in PATH.
set -eu
"${ZIG:-zig}" c++ -target wasm32-freestanding -std=c++17 -O3 -ffast-math -fno-exceptions -fno-rtti \
 -fno-builtin -nostdlib -fvisibility=hidden -Wl,--no-entry -Wl,--export-memory -Wl,--strip-all \
 -Wl,-z,stack-size=131072 -Wl,--max-memory=67108864 art/relief.cpp -o static/relief.wasm
