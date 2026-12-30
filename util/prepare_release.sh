#!/usr/bin/env bash
# Used by the release workflow.
#   check: the version must be new, and the release notes must be written for it
#   draft: collect the built files and create a draft release with all of them
set -euo pipefail

cd "$(dirname "$0")/.."

NOTES=".github/release_notes.md"
VERSION="$(node -p "require('./package.json').version")"

check() {
    if [ "$(head -n 1 "$NOTES")" != "<!-- $VERSION -->" ]; then
        echo "::error::$NOTES must start with '<!-- $VERSION -->'"
        exit 1
    fi

    if [ -n "$(git ls-remote origin "refs/tags/$VERSION")" ]; then
        echo "::error::There already is a tag $VERSION"
        exit 1
    fi

    if gh release view "$VERSION" > /dev/null 2>&1; then
        echo "::error::There already is a release or a draft for $VERSION"
        exit 1
    fi
}

draft() {
    local out="build/release"
    mkdir -p "$out"

    cp build/armv7/valetudo "$out/valetudo-armv7"
    cp build/armv7/valetudo-lowmem "$out/valetudo-armv7-lowmem"
    cp build/aarch64/valetudo "$out/valetudo-aarch64"
    cp build/armv7/valetudo.upx "$out/valetudo-armv7.upx"
    cp build/armv7/valetudo-lowmem.upx "$out/valetudo-armv7-lowmem.upx"
    cp build/aarch64/valetudo.upx "$out/valetudo-aarch64.upx"
    cp build/valetudo_release_manifest.json "$out/"
    cp build/valetudo.openapi.schema.json "$out/"

    tail -n +2 "$NOTES" > build/release_notes.md

    gh release create "$VERSION" "$out"/* \
        --draft \
        --target "$(git rev-parse HEAD)" \
        --title "$VERSION" \
        --notes-file build/release_notes.md
}

case "${1:-}" in
    check) check ;;
    draft) draft ;;
    *) echo "Usage: $0 check|draft"; exit 1 ;;
esac
