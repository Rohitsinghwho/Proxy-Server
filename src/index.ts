#!/usr/bin/env node


import http from 'http';
import https from 'https';
import { argv } from 'process';
import { IncomingMessage,ServerResponse } from 'http';
import { CacheEntry } from './myTypes.js';


let origin:string|undefined;
let PORT:number|undefined;
const cache=new Map<string,CacheEntry>();
const CACHE_TTL=5*60*1000; // 5 minutes
const MAX_CACHE_SIZE=50*1024*2024; // 50MB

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

    // ONLY CACHE GET REQUESTS
    if(req.method!=='GET'){
        forwardRequest(req,res);
        return;
    }


    const cachedKey=`${req.url}`;
    const cachedResponse=cache.get(cachedKey);

    //check cache-HIT & not expired
    if(cachedResponse&&Date.now()-cachedResponse.timestamp<CACHE_TTL){
        console.log('CACHE HIT:',cachedKey);
        res.writeHead(cachedResponse.statusCode,{
            ...cachedResponse.headers,
            'x-cache':'HIT'
        });
        res.end(cachedResponse.body);
        return;
    }
    
    // cache miss - fetch and buffer
    forwardRequest(req,res,cachedKey);

});

function forwardRequest(req:IncomingMessage,res:ServerResponse,cachedKey?:string){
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
           let body=Buffer.alloc(0);
           originRes.on('data',(chunk:Buffer)=>{
                body=Buffer.concat([body,chunk]);
           });
           originRes.on('end',()=>{
              res.writeHead(originRes.statusCode||200,originRes.headers);
              res.end(body);

            //   store in cache if it's a GET request
            if(cachedKey&&req.method==='GET'){
                cache.set(cachedKey,{
                    statusCode:originRes.statusCode||200,
                    headers:originRes.headers,
                    body,
                    timestamp:Date.now()
                })
            }
           });

        });
    
        forwardReq.on('error',(err:Error)=>{
            console.error('Error forwarding request:', err);    
            res.statusCode=500;
            res.end('Internal Server Error');
        }
        );
        req.pipe(forwardReq);
}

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





