import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import React from 'react';
import {renderToString} from 'react-dom/server';
import {createServer} from 'vite';

const server=await createServer({configFile:false,server:{middlewareMode:true},appType:'custom'});
const noop=()=>{};
try{
 const {Overview,Upload,Viewer,Results}=await server.ssrLoadModule('/src/pages.jsx');
 const {Evaluation}=await server.ssrLoadModule('/src/evaluation.jsx');
 const ev=JSON.parse(await readFile(new URL('../../backend/models/evaluation.json',import.meta.url),'utf8'));
 const scan={id:'test',source:'Research scan',threshold:0.75,summary:'Research summary',
  facts:{total:1,analyzed:1,flagged:1,unflagged:0},
  slices:[{index:1,score:0.9,flag:true,image:'data:image/png;base64,',quality_notes:[]}]};
 const cases=[
  [Overview,{current:scan,scans:[scan],ev,go:noop,openScan:noop},'Research dashboard'],
  [Upload,{files:[],choose:noop,remove:noop,approved:false,setApproved:noop,viewOnly:false,setViewOnly:noop,upload:noop,ready:true},'Import MRI series'],
  [Viewer,{scan,index:0,step:noop,explain:noop,go:noop},'Image viewport'],
  [Results,{scan,go:noop,notes:'',setNotes:noop,setReviewed:noop,saveReview:noop,exportReport:noop},'Image 1 preview'],
  [Evaluation,{ev,state:'ready',manual:{},setManual:noop,check:noop,exportEvidence:noop},'Confusion matrix']
 ];
 for(const [Component,props,expected] of cases){
  const html=renderToString(React.createElement(Component,props));
  assert.ok(html.includes(expected),'Missing '+expected);
  console.log('Rendered:',expected);
 }
}finally{await server.close()}
