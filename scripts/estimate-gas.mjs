import fs from 'node:fs';
import { ethers } from 'ethers';
const RPC = 'https://sepolia.base.org';
const provider = new ethers.JsonRpcProvider(RPC);
const from = '0x3b423C0f7E210488820d96EF34685Cf2F1e7F522'; // deployer (nilly testnet wallet)
const bytecode = fs.readFileSync('contracts/out/SageSignalRegistry.bytecode.txt', 'utf8').trim();
const abi = JSON.parse(fs.readFileSync('contracts/out/SageSignalRegistry.abi.json', 'utf8'));
const factory = new ethers.ContractFactory(abi, bytecode);
const deployTx = await factory.getDeployTransaction(from);
const deployGas = await provider.estimateGas({ ...deployTx, from });
const fee = await provider.getFeeData();
const gasPrice = fee.gasPrice ?? 6000000n;
const fmt = (g) => `${g} gas = ${(Number(g * gasPrice) / 1e18).toFixed(9)} ETH @ ${(Number(gasPrice) / 1e9).toFixed(4)} gwei`;
// publishSignal estimate needs a deployed contract; estimate against a dummy address with the calldata
const iface = new ethers.Interface(abi);
const ticker = ethers.encodeBytes32String('NVDAc');
const data = iface.encodeFunctionData('publishSignal', [ticker, 1, 6500, 361995000, 'NVDAc NAV $361.995 (+1.2% vs prev). Momentum rule v1: BUY.']);
const dummy = '0x0000000000000000000000000000000000000001';
let pubGas = null;
try { pubGas = await provider.estimateGas({ from, to: dummy, data }); } catch (e) { console.log('publish estimate vs dummy failed (expected, no code):', e.message.slice(0, 120)); }
console.log('chainId:', (await provider.getNetwork()).chainId);
console.log('gasPrice wei:', gasPrice.toString());
console.log('DEPLOY:', fmt(deployGas));
console.log('publishSignal calldata bytes:', (data.length - 2) / 2, '| est vs dummy:', pubGas ? fmt(pubGas) : 'n/a (needs deployed contract; ~90-130k gas typical for this fn, will measure on deploy)');
console.log('follow() calldata bytes:', (iface.encodeFunctionData('follow', [ticker]).length - 2) / 2, '-> ~45-55k gas typical');
console.log('ETH price assumption $3300: deploy ≈ $' + (Number(deployGas * gasPrice) / 1e18 * 3300).toFixed(4));
