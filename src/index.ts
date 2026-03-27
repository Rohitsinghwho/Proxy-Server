#!/usr/bin/env node


import http from 'http';
import { argv } from 'process';
import { IncomingMessage,ServerResponse } from 'http';

let origin:string|undefined;
let PORT:number|undefined;

for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--port' && argv[i + 1]) {
    PORT = parseInt(argv[i + 1]);
  }
  if (argv[i] === '--origin' && argv[i + 1]) {
    origin = argv[i + 1];
  }
}

if(!PORT||!origin){
    console.error('Please specify a port using --port <number> and an origin using --origin <url>');
    process.exit(1);
}
const proxy= http.createServer((req:IncomingMessage,res:ServerResponse)=>{
    res.writeHead(200,{'Content-Type':'text/plain'});
    res.end('Hello World\n');
});
proxy.listen(PORT,()=>{
    console.log('Proxy server is running on http://localhost:' + PORT);
});

// http server




