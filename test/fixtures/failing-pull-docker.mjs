#!/usr/bin/env node
// Stand-in container engine whose daemon responds to `version`, reports images missing, and fails `pull`.
const command = process.argv[2];
if (command === 'version') process.stdout.write('29.0.0-fake\n');
else process.exit(1);
