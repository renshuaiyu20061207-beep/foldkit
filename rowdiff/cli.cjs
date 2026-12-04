#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const diff = require('./core.js');
const args = process.argv.slice(2);
const usage = '用法：node cli.cjs 原表.csv 新表.csv 唯一列名 > changes.csv\n';

if (args.length === 1 && ['-h', '--help'].includes(args[0])) {
  process.stdout.write(usage);
} else if (args.length !== 3) {
  process.stderr.write(usage);
  process.exitCode = 2;
} else {
  try {
    const decoder = new TextDecoder('utf-8', {fatal: true});
    const [before, after] = args.slice(0, 2).map(path => decoder.decode(fs.readFileSync(path)));
    process.stdout.write(diff.toCsv(diff.compare(before, after, args[2])));
  } catch (error) {
    process.stderr.write(error.message + '\n');
    process.exitCode = 1;
  }
}
