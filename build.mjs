import {build} from 'esbuild'
import fs from 'node:fs'
const b=await build({entryPoints:['main.js'],bundle:true,minify:true,write:false,legalComments:'inline'})
fs.writeFileSync('index.html',fs.readFileSync('page.html','utf8').replace('__JS__',()=>b.outputFiles[0].text+'\n/*'+fs.readFileSync('THREE-LICENSE.txt','utf8')+'*/'))

