#!/bin/sh
# Rebuilds web/js/rt.wasm (only needed if you edit rt.c). Needs clang + lld.
cd "$(dirname "$0")" && clang --target=wasm32 -O3 -mbulk-memory -msimd128 -nostdlib -ffreestanding -fno-strict-aliasing -Wno-everything -Wl,--no-entry,--import-memory,--import-table,--global-base=131072,-z,stack-size=32768,--max-memory=4294967296,--initial-memory=33554432 -o ../web/js/rt.wasm rt.c
