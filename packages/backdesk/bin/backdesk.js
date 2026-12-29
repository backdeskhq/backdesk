#!/usr/bin/env node
// npx backdesk hash            asks for a password and prints its hash
// npx backdesk hash <password> hashes the argument (it stays in your shell history)
// npx backdesk start           runs the panel as a server of its own, from backdesk.config.js (src/standalone.js)
//
// The hash goes in the `password` of a user of the `users` option, where it can be committed.
const readline = require('readline');
const passwords = require('../src/auth/passwords');

const usage = () => {
  console.log('Usage: backdesk hash [password]');
  console.log('       backdesk start [--config <file>] [--port <port>] [--host <host>]');
};

const askPassword = () => {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    // The typed characters are not echoed
    rl._writeToOutput = text => {
      if (text.includes('Password')) {
        rl.output.write(text);
      }
    };
    rl.question('Password: ', answer => {
      rl.output.write('\n');
      rl.close();
      resolve(answer);
    });
  });
};

const main = async () => {
  const [command, argument] = process.argv.slice(2);
  if (command === 'start') {
    await require('../src/standalone').start({ args: process.argv.slice(3) });
    return;
  }
  if (command !== 'hash') {
    usage();
    process.exit(command ? 1 : 0);
  }
  const password = typeof argument === 'string' ? argument : await askPassword();
  if (!passwords.isValid(password)) {
    console.error(`The password must be ${passwords.MIN_LENGTH} to ${passwords.MAX_LENGTH} characters long`);
    process.exit(1);
  }
  console.log(await passwords.hash(password));
};

main().catch(e => {
  console.error(e && e.message);
  process.exit(1);
});
