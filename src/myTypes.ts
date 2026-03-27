import http from 'http';

export interface CacheEntry {
    statusCode:number;
    headers:http.IncomingHttpHeaders;
    body:Buffer;
    timestamp:number;
}