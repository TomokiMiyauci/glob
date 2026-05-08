# glob

Universal globbing utility.

This project provides a simple glob solution that runs on any runtime and relies
solely on web standards APIs.

## Table of Contents

- [Install](#install)
- [Usage](#usage)
- [API](#api)
- [License](#license)

## Install

Deno:

```bash
deno add jsr:@miyauci/glob
```

## Usage

```ts
import { Glob } from "@miyauci/glob";
import { DenoFileSystem } from "@miyauci/glob/deno";

const fs = new DenoFileSystem();
const glob = new Glob(fs);
const source = new URL("file:///path/to/**/\/*.txt");
const iter = glob.walk(source);

for await (const entry of iter) {
  console.log(entry.type, entry.url);
}
```

## API

See [Doc](https://jsr.io/@miyauci/glob).

## License

[MIT](LICENSE)
