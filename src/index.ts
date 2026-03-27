#!/usr/bin/env node


import http from 'http';
import https from 'https';
import { argv } from 'process';
import { IncomingMessage,ServerResponse } from 'http';

let origin:string|undefined;
let PORT:number|undefined;



for (let i: number = 0; i < argv.length; i++) {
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

// http server
const proxy= http.createServer((req:IncomingMessage,res:ServerResponse)=>{
    const originurl=new URL(origin!);
    const httpModule=originurl.protocol==='https:'?https:http;
    const options={
    hostname:originurl.hostname,
    port:originurl.port||(originurl.protocol==='https:'?443:80),
    path:originurl.pathname+(req.url||''),
    method:req.method,
    headers:{
        ...req.headers,
        host:originurl.hostname
    }
    }
    const forwardReq=httpModule.request(options,(originRes:IncomingMessage)=>{
        res.writeHead(originRes.statusCode||200,originRes.headers);
        originRes.pipe(res);    
    });

    forwardReq.on('error',(err:Error)=>{
        console.error('Error forwarding request:', err);    
        res.statusCode=500;
        res.end('Internal Server Error');
    }
    );

    req.pipe(forwardReq);
});

proxy.on('error',(err:NodeJS.ErrnoException)=>{
     if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use.`);
    process.exit(1);
  }
   
});

proxy.listen(PORT,()=>{
    console.log('Proxy server is running on http://localhost:' + PORT);
    console.log('Proxying requests to ' + origin);

});





