// Use original STL extents and a single exact factor to avoid compounded rounding.
export function readPositive(raw){
 const s=String(raw).trim().replace(',', '.');
 if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))return NaN;
 const v=Number(s);return v>0&&Number.isFinite(v)?v:NaN;
}
export function dimensionFactor(size,axis,value){
 const v=readPositive(value);
 return size[axis]>0?v/size[axis]:NaN;
}
export function scaledDimensions(size,factor){return size.map(x=>x*factor)}
export function planDimensions(size,factor,limit){
 const dims=scaledDimensions(size,factor);
 const counts=dims.map(x=>Math.max(1,Math.ceil(x/limit-1e-10)));
 return {dims,counts,total:counts.reduce((a,b)=>a*b,1)};
}
export function formatDimension(v){return Number.isFinite(v)?(v>=0.001?String(+v.toFixed(3)):v.toFixed(12).replace(/0+$/,'').replace(/\.$/,'')):''}
