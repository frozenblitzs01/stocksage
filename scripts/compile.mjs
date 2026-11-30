import solc from 'solc';
import fs from 'node:fs';
const src = fs.readFileSync('contracts/SageSignalRegistry.sol', 'utf8');
const input = { language: 'Solidity', sources: { 'SageSignalRegistry.sol': { content: src } },
  settings: { optimizer: { enabled: true, runs: 200 }, outputSelection: { '*': { '*': ['abi', 'evm.bytecode'] } } } };
const out = JSON.parse(solc.compile(JSON.stringify(input)));
if (out.errors) for (const e of out.errors) console.log(e.severity.toUpperCase(), e.formattedMessage.split('\n')[0]);
const c = out.contracts['SageSignalRegistry.sol']['SageSignalRegistry'];
if (!c) { console.log('COMPILE FAILED'); process.exit(1); }
fs.mkdirSync('contracts/out', { recursive: true });
fs.writeFileSync('contracts/out/SageSignalRegistry.abi.json', JSON.stringify(c.abi, null, 2));
fs.writeFileSync('contracts/out/SageSignalRegistry.bytecode.txt', '0x' + c.evm.bytecode.object);
console.log('bytecode bytes:', c.evm.bytecode.object.length / 2);
console.log('abi functions:', c.abi.filter(x => x.type === 'function').map(x => x.name).join(', '));
