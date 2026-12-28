'use strict';const A=require('./web/grade05-math.js'),fs=require('node:fs');let q=JSON.parse(fs.readFileSync(0,'utf8'));process.stdout.write(Buffer.from(A.compile(q)));
