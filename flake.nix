{
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  outputs =
    { nixpkgs, ... }:
    let
      pkgs = nixpkgs.legacyPackages.aarch64-darwin;
      blood = pkgs.stdenvNoCC.mkDerivation rec {
        pname = "blood";
        version = "0.0.28";
        src = pkgs.fetchurl {
          url = "https://github.com/anomalyco/blood/releases/download/v${version}/blood-${version}-macos-arm64.tar.gz";
          sha256 = "67037f4b13d6e8eacfd9f320dac2a02f9f6fe393263bed06d02ba281db2d9ee1";
        };
        sourceRoot = ".";
        dontStrip = true;
        installPhase = ''
          mkdir -p $out/bin
          cp -R blood blood-dev std-store $out/bin/
        '';
      };
    in
    {
      devShells.aarch64-darwin.default = pkgs.mkShellNoCC {
        packages = [
          pkgs.nodejs_24
          blood
          pkgs.cloudflared
          pkgs.binaryen
        ];
        BLOOD_CC = "${pkgs.llvmPackages.clang-unwrapped}/bin/clang";
        BLOOD_WASM_LD = "${pkgs.llvmPackages.lld}/bin/wasm-ld";
      };
    };
}
