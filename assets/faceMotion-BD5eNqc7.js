import{r as ae,p as Be,bN as to,bO as oo,bP as so,bQ as no,bR as ao,bS as ro,bT as io,bU as lo,bV as co,bW as fo,bX as ho,bY as mo,J as we,B as ie,z as Oe,g as ct,v as ft,w as ht,x as mt,y as pt,F as G,ao as ue,q as Q,D as be,ag as re,af as pe,ac as Ae,V as Y,t as ge,_ as po,bH as De,az as ut,M as J,aw as Fe,e as F,ap as de,aq as Ue,bK as bt,b as fe,bZ as We,Q as Ie,C as ve,b_ as uo,b$ as go,am as vo,c0 as xo,c1 as Pt,c2 as bo,c3 as Ut,an as je,X as st,c4 as et,c5 as yo,ae as Vt,c6 as _t,ak as nt,a0 as wo,c7 as ko,al as dt,aa as yt,ab as Mo,c8 as Co,S as zo,c9 as wt}from"./index-ui8E5odC.js";function kt(t,e){let a;return(...s)=>{window.clearTimeout(a),a=window.setTimeout(()=>t(...s),e)}}function So({debounce:t,scroll:e,polyfill:a,offsetSize:s}={debounce:0,scroll:!1,offsetSize:!1}){const r=a||(typeof window>"u"?class{}:window.ResizeObserver);if(!r)throw new Error("This browser does not support ResizeObserver out of the box. See: https://github.com/react-spring/react-use-measure/#resize-observer-polyfills");const[f,p]=ae.useState({left:0,top:0,width:0,height:0,bottom:0,right:0,x:0,y:0}),d=ae.useRef({element:null,scrollContainers:null,resizeObserver:null,lastBounds:f,orientationHandler:null}),i=t?typeof t=="number"?t:t.scroll:null,l=t?typeof t=="number"?t:t.resize:null,n=ae.useRef(!1);ae.useEffect(()=>(n.current=!0,()=>void(n.current=!1)));const[o,x,b]=ae.useMemo(()=>{const c=()=>{if(!d.current.element)return;const{left:u,top:v,width:k,height:w,bottom:y,right:C,x:M,y:z}=d.current.element.getBoundingClientRect(),L={left:u,top:v,width:k,height:w,bottom:y,right:C,x:M,y:z};d.current.element instanceof HTMLElement&&s&&(L.height=d.current.element.offsetHeight,L.width=d.current.element.offsetWidth),Object.freeze(L),n.current&&!Ao(d.current.lastBounds,L)&&p(d.current.lastBounds=L)};return[c,l?kt(c,l):c,i?kt(c,i):c]},[p,s,i,l]);function h(){d.current.scrollContainers&&(d.current.scrollContainers.forEach(c=>c.removeEventListener("scroll",b,!0)),d.current.scrollContainers=null),d.current.resizeObserver&&(d.current.resizeObserver.disconnect(),d.current.resizeObserver=null),d.current.orientationHandler&&("orientation"in screen&&"removeEventListener"in screen.orientation?screen.orientation.removeEventListener("change",d.current.orientationHandler):"onorientationchange"in window&&window.removeEventListener("orientationchange",d.current.orientationHandler))}function m(){d.current.element&&(d.current.resizeObserver=new r(b),d.current.resizeObserver.observe(d.current.element),e&&d.current.scrollContainers&&d.current.scrollContainers.forEach(c=>c.addEventListener("scroll",b,{capture:!0,passive:!0})),d.current.orientationHandler=()=>{b()},"orientation"in screen&&"addEventListener"in screen.orientation?screen.orientation.addEventListener("change",d.current.orientationHandler):"onorientationchange"in window&&window.addEventListener("orientationchange",d.current.orientationHandler))}const g=c=>{!c||c===d.current.element||(h(),d.current.element=c,d.current.scrollContainers=Yt(c),m())};return Ro(b,!!e),Lo(x),ae.useEffect(()=>{h(),m()},[e,b,x]),ae.useEffect(()=>h,[]),[g,f,o]}function Lo(t){ae.useEffect(()=>{const e=t;return window.addEventListener("resize",e),()=>void window.removeEventListener("resize",e)},[t])}function Ro(t,e){ae.useEffect(()=>{if(e){const a=t;return window.addEventListener("scroll",a,{capture:!0,passive:!0}),()=>void window.removeEventListener("scroll",a,!0)}},[t,e])}function Yt(t){const e=[];if(!t||t===document.body)return e;const{overflow:a,overflowX:s,overflowY:r}=window.getComputedStyle(t);return[a,s,r].some(f=>f==="auto"||f==="scroll")&&e.push(t),[...e,...Yt(t.parentElement)]}const Bo=["x","y","top","bottom","left","right","width","height"],Ao=(t,e)=>Bo.every(a=>t[a]===e[a]);function Fo({ref:t,children:e,fallback:a,resize:s,style:r,gl:f,events:p=lo,eventSource:d,eventPrefix:i,shadows:l,linear:n,flat:o,legacy:x,orthographic:b,frameloop:h,dpr:m,performance:g,raycaster:c,camera:u,scene:v,onPointerMissed:k,onCreated:w,...y}){ae.useMemo(()=>oo(mo),[]);const C=so(),[M,z]=So({scroll:!0,debounce:{scroll:50,resize:0},...s}),L=ae.useRef(null),B=ae.useRef(null);ae.useImperativeHandle(t,()=>L.current);const P=no(k),S=ae.useCallback(q=>P.current==null?void 0:P.current(q),[P]),[X,A]=ae.useState(!1),[R,V]=ae.useState(!1);if(X)throw X;if(R)throw R;const D=ae.useRef(null),[U,_]=ao(),T=ae.useRef(null),j=()=>d?ho(d)?d.current:d:B.current;ae.useInsertionEffect(()=>()=>{const q=D.current;D.current=null,q==null||q.unmount()},[]),ro(()=>{const q=L.current;z.width>0&&z.height>0&&q&&(D.current||(D.current=io(q)),D.current.configure({gl:f,scene:v,events:p,shadows:l,linear:n,flat:o,legacy:x,orthographic:b,frameloop:h,dpr:m,performance:g,raycaster:c,camera:u,size:z,onPointerMissed:S,onCreated:I=>{var W;T.current=I,I.events.connect==null||I.events.connect((W=j())!=null?W:B.current),i&&I.setEvents({compute:(Z,H)=>{const O=Z[i+"X"],oe=Z[i+"Y"];H.pointer.set(O/H.size.width*2-1,-(oe/H.size.height)*2+1),H.raycaster.setFromCamera(H.pointer,H.camera)}}),w==null||w(I)}}).catch(V),D.current.ready.status==="fulfilled"?D.current.render(Be.jsx(C,{children:Be.jsx(co,{set:V,children:Be.jsx(ae.Suspense,{fallback:Be.jsx(fo,{set:A}),children:e??null})})})):D.current.ready.status==="pending"&&_(D.current.ready))}),ae.useEffect(()=>{var q;const I=(q=T.current)==null?void 0:q.get(),W=j();I&&W&&I.events.connected!==W&&(I.events.connect==null||I.events.connect(W))}),ae.useEffect(()=>{const q=L.current;return()=>{var I;q.isConnected||(I=D.current)==null||I.unmount()}},[]);const E=d?"none":"auto";return Be.jsxs("div",{ref:B,style:{position:"relative",width:"100%",height:"100%",overflow:"hidden",pointerEvents:E,...r},...y,children:[Be.jsx("div",{ref:M,style:{width:"100%",height:"100%"},children:Be.jsx("canvas",{ref:L,style:{display:"block"},children:a})}),U]})}function Js(t){return Be.jsx(to,{children:Be.jsx(Fo,{...t})})}function en(t){const e=new Map,a=new Map,s=t.clone();return Et(t,s,function(r,f){e.set(f,r),a.set(r,f)}),s.traverse(function(r){if(!r.isSkinnedMesh)return;const f=r,p=e.get(r),d=p.skeleton.bones;f.skeleton=p.skeleton.clone(),f.bindMatrix.copy(p.bindMatrix),f.skeleton.bones=d.map(function(i){return a.get(i)}),f.bind(f.skeleton,f.bindMatrix)}),s}function Et(t,e,a){a(t,e);for(let s=0;s<t.children.length;s++)Et(t.children[s],e.children[s],a)}function tn(t,e){return e?`seated/${t}-table-v${t==="rogue"?15:t==="raven"?8:t==="cat"?6:7}-packed`:t==="rogue"?"preview/rogue-art-v4-packed":t==="boar"?"preview/boar-art-v3-packed":`preview/${t}-art-v2${t==="mage"?"-packed":""}`}const on={fox:1.9,raven:1.35,boar:1.99,cat:1.9,mage:3.4,rogue:1.45},sn={fox:{file:we("chars/fox.png"),height:1.96,aspect:.454},raven:{file:we("chars/raven.png"),height:2.06,aspect:.539},boar:{file:we("chars/boar.png"),height:1.9,aspect:.6},cat:{file:we("chars/cat.png"),height:1.52,aspect:.567},mage:{file:we("chars/mage-preview.webp"),height:1.86,aspect:2/3},rogue:{file:we("chars/rogue-preview.webp"),height:1.9,aspect:2/3}};function xe(t,e=!1){const a=t[0].index!==null,s=new Set(Object.keys(t[0].attributes)),r=new Set(Object.keys(t[0].morphAttributes)),f={},p={},d=t[0].morphTargetsRelative,i=new ie;i.morphTargetsRelative=d;let l=0;for(let n=0;n<t.length;++n){const o=t[n];let x=0,b=0;if(a!==(o.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+n+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(const h in o.attributes){if(!s.has(h))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+n+'. All geometries must have compatible attributes; make sure "'+h+'" attribute exists among all geometries, or in none of them.'),null;f[h]===void 0&&(f[h]=[]),f[h].push(o.attributes[h]),x++}if(x!==s.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+n+". Make sure all geometries have the same number of attributes."),null;if(d!==o.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+n+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(const h in o.morphAttributes){if(!r.has(h))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+n+".  .morphAttributes must be consistent throughout all geometries."),null;if(o.morphAttributes[h].length!==t[0].morphAttributes[h].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+n+'. All geometries must have the same number of morph targets for the "'+h+'" morph attribute.'),null;p[h]===void 0&&(p[h]=[]),p[h].push(o.morphAttributes[h]),b++}if(b!==r.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+n+". Make sure all geometries have the same number of morph attributes."),null;if(e){let h;if(a)h=o.index.count;else if(o.attributes.position!==void 0)h=o.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+n+". The geometry must have either an index or a position attribute"),null;i.addGroup(l,h,n),l+=h}}if(a){let n=0;const o=[];for(let x=0;x<t.length;++x){const b=t[x].index;for(let h=0;h<b.count;++h)o.push(b.getX(h)+n);n+=t[x].attributes.position.count}i.setIndex(o)}for(const n in f){const o=Mt(f[n]);if(!o)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+n+" attribute."),null;i.setAttribute(n,o)}for(const n in p){const o=p[n][0].length;if(o!==0){i.morphAttributes=i.morphAttributes||{},i.morphAttributes[n]=[];for(let x=0;x<o;++x){const b=[];for(let m=0;m<p[n].length;++m)b.push(p[n][m][x]);const h=Mt(b);if(!h)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+n+" morphAttribute."),null;i.morphAttributes[n].push(h)}}}return i}function Mt(t){let e,a,s,r=-1,f=0;for(let l=0;l<t.length;++l){const n=t[l];if(e===void 0&&(e=n.array.constructor),e!==n.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(a===void 0&&(a=n.itemSize),a!==n.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(s===void 0&&(s=n.normalized),s!==n.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(r===-1&&(r=n.gpuType),r!==n.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;f+=n.count*a}const p=new e(f),d=new Oe(p,a,s);let i=0;for(let l=0;l<t.length;++l){const n=t[l];if(n.isInterleavedBufferAttribute){const o=i/a;for(let x=0,b=n.count;x<b;x++)for(let h=0;h<a;h++){const m=n.getComponent(x,h);d.setComponent(x+o,h,m)}}else p.set(n.array,i);i+=n.count*a}return r!==void 0&&(d.gpuType=r),d}function Dt(t,e,a,s){const r=new ge(e,a);return r.name=s,r.bind(t.skeleton,t.bindMatrix),r.frustumCulled=!1,t.add(r),()=>{t.remove(r),e.dispose(),a.dispose()}}function Xo(){const t=new Uint8Array(16384);let e=832;for(let s=0;s<t.length;s++)e=Math.imul(e,1664525)+1013904223|0,t[s]=e>>>24;const a=new ct(t,128,128,ft);return a.wrapS=a.wrapT=ht,a.magFilter=mt,a.minFilter=pt,a.generateMipmaps=!0,a.needsUpdate=!0,a}function Po(t,e){const a=t.material,s=a.clone();return s.customProgramCacheKey=()=>a.customProgramCacheKey()+"-fox-metal",s.onBeforeCompile=(r,f)=>{a.onBeforeCompile(r,f),r.uniforms.foxGrain={value:e},r.vertexShader=`varying vec3 foxRest;
`+r.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
foxRest = position;`),r.fragmentShader=`uniform sampler2D foxGrain; varying vec3 foxRest;
`+r.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
        // 链条从眼角绕开颧骨，向下贴近衣领。上端与原镜片共用同一枚吊耳。
        // 沿实测环心拟合两段曲线，链条绕过面颊后才向吊耳内收。
        float bend = smoothstep(.645,.739,foxRest.y);
        float clasp = smoothstep(.709,.757,foxRest.y);
        vec2 chainCenter = vec2(.1318-.004*clasp,.250+.039*bend-.006*smoothstep(.733,.753,foxRest.y));
        vec2 link = abs(foxRest.xz-chainCenter);
        float chain = (1.-smoothstep(.0027,.0038,link.x)) * (1.-smoothstep(.004,.006,link.y))
          * smoothstep(.522,.54,foxRest.y) * (1.-smoothstep(.746,.755,foxRest.y));
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.67,.355,.091),chain*.83);
        // 耳缘逆光面降低烘焙贴图的白边，保留耳内浅色细绒。
        float crest = smoothstep(.86,.98,foxRest.y)*smoothstep(.08,.125,abs(foxRest.x));
        diffuseColor.rgb *= mix(vec3(1.),vec3(.80,.57,.46),crest);
        vec3 q=vec3(abs(foxRest.x),foxRest.yz);
        vec2 arc=vec2(q.y+.21*q.x+.27*q.z-.77*q.x*q.x, q.x-.31*q.z);
        vec2 comb=vec2(q.x-.43*q.y-.24*q.z+.049*sin(9.*q.y),q.y);
        vec2 fibers=mix(arc,comb,smoothstep(.803,.85,q.y)+1.-smoothstep(.605,.689,q.y));
        float tuft=texture2D(foxGrain,fibers*vec2(4.6,.54)).r-.5;
        // 鼻侧白毛的底绒跨过原图烘焙的直线黑缝，眼睑、鼻尖和真正的嘴角不参与。
        float leftCheek=1.-step(0.,foxRest.x);
        vec3 muzzleUV=(q-vec3(.069+.009*leftCheek,.697+.01*leftCheek,.356))/vec3(.055,.041,.073);
        float muzzleCoat=1.-smoothstep(.41,1.24,dot(muzzleUV,muzzleUV));
        float paleBand=1.-smoothstep(.006,.022,abs(q.y-.696-.64*(q.x-.065)-.008*leftCheek));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.63,.49,.38)*(.86+.28*tuft),.63*muzzleCoat*paleBand);
        // 鼻尖后的烘焙黑斑位于右侧白毛上。用吻部曲面限定毛色，保留前端鼻翼和下方唇线。
        vec3 whiskerRoot=(foxRest-vec3(.041,.69,.431))/vec3(.015,.024,.022);
        float whiskerCoat=(1.-smoothstep(.37,1.48,dot(whiskerRoot,whiskerRoot)))
          *(1.-smoothstep(.438,.448,q.z))*smoothstep(.669,.683,q.y);
        vec3 creamFur=vec3(.56,.424,.314)*(.92+.33*tuft);
        diffuseColor.rgb=mix(diffuseColor.rgb,creamFur,whiskerCoat*.94);
        // 颧骨下方的浅色毛尖沿毛流过渡，保留嘴角下缘的表情阴影。
        float cheekDown=smoothstep(.044,.094,q.x)*(1.-smoothstep(.15,.19,q.x))
          *smoothstep(.644,.683,q.y)*(1.-smoothstep(.696,.737,q.y))*smoothstep(.175,.266,q.z);
        diffuseColor.rgb+=vec3(.097,.076,.055)*cheekDown*(1.+.48*tuft)*(1.-chain);
        float foxEye=1.-smoothstep(.044,.074,length(q.xy-vec2(.069,.774)));
        float bare=max(foxEye,smoothstep(.393,.424,q.z));
        diffuseColor.rgb*=1.+(.36*tuft)*(1.-bare)*(1.-chain);`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
metalnessFactor = mix(metalnessFactor,.55,chain);`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor,.27,chain);`).replace("#include <opaque_fragment>",`outgoingLight += chain * vec3(.14,.065,.015);
#include <opaque_fragment>`)},t.material=s,()=>{t.material=a,s.dispose()}}function Ct(t,e,a=!1){const s=t.geometry.attributes,r=[],f=[],p=[],d=t.skeleton.bones.findIndex(A=>A.name==="tail_independent_trial"),i=[],l=[],n=[],o=[];for(let A=0;A<s.position.count;A++){const R=s.position.getX(A),V=s.position.getY(A),D=s.position.getZ(A),U=Math.abs(R);if(a){s.skinIndex.getX(A)===d&&V<-.14?r.push(A):U>.226&&V<.132&&V>-.09&&D>.04&&f.push(A);continue}R>.09&&R<.15&&V<.799&&D>.222||R>.07&&V>.74&&V<.807&&D>.175||(U>.041&&U<.098&&D>.316&&D<.388&&V>.669&&V<.725&&p.push(A),V>.84&&U>.081&&D<.31?i.push(A):V>.842&&U<.1&&D<.285?o.push(A):V>.686&&V<.787&&U>.105&&D<.305?l.push(A):V>.503&&V<.628&&U<.077&&D>.163&&D<.3&&n.push(A))}let x=4713;function b(){return x=Math.imul(x,1664525)+1013904223|0,(x>>>0)/4294967296}const h=[],m=[],g=[],c=[],u=[],v=[],k=[],w=new Y,y=new Y,C=new Y,M=new Y,z=new Y,L=new Y;function B(A,R,V){if(!A.length)return;const D=Math.min(A.length,Math.round(R*(e?.47:1)));for(let U=0;U<D;U++){const _=A[Math.floor((U+b())*A.length/D)];w.fromBufferAttribute(s.position,_),y.fromBufferAttribute(s.normal,_).normalize();const T=Math.sign(w.x),j=b(),E=(b()-.5)*.29,q=A===i&&y.z>.35&&w.y<.955,I=V*(.4+.7*j),W=I*(.034+b()*.048);A===r?C.set(-.49+E,-1,-.25+E):A===f?C.set(.45*T+E,-1,-.08):A===p?C.set(.74*T+E,.12+E,-.94):A===l?C.set(T,-.18+4.2*(w.y-.72)+E,-.51+E):A===i?C.set(T*(q?.44:.64)+E,.84,q?.06:-.34):A===o?C.set(-.34+E,.81,-.55+E):C.set(w.x*4+E,-1,.03),C.addScaledVector(y,-.86*C.dot(y)).normalize(),M.crossVectors(C,y).normalize();const Z=h.length/3,H=.73+.47*b();for(const O of[0,.52,1]){const oe=W*(1-O*.992),ee=I*(-.073+.78*O-.34*O*O);for(const se of[-1,1]){z.copy(w).addScaledVector(C,I*O).addScaledVector(y,ee).addScaledVector(M,oe*se+E*I*O*O),L.copy(y).addScaledVector(M,.27*se).addScaledVector(C,-.16*O).normalize(),h.push(z.x,z.y,z.z),m.push(L.x,L.y,L.z);const $=H*(.81+O*.42);g.push($*(q?1.24:1),$*(q?1.17:.99),$*(q?1.09:.95)),c.push(s.uv.getX(_),s.uv.getY(_));for(let te=0;te<4;te++)u.push(s.skinIndex.getComponent(_,te)),v.push(s.skinWeight.getComponent(_,te))}}for(const O of[Z,Z+2])k.push(O,O+1,O+2,O+2,O+1,O+3)}}B(r,1750,.036),B(f,730,.013),B(i,1400,.013),B(o,350,.021),B(l,1390,.021),B(n,820,.014),B(p,560,.011);const P=new ie;P.setIndex(k),P.setAttribute("position",new G(h,3)),P.setAttribute("normal",new G(m,3)),P.setAttribute("color",new G(g,3)),P.setAttribute("uv",new G(c,2)),P.setAttribute("skinIndex",new ue(u,4)),P.setAttribute("skinWeight",new G(v,4));const S=t.material,X=new Q({map:S.map,side:be,roughness:.94,vertexColors:!0});return X.customProgramCacheKey=()=>S.customProgramCacheKey()+"-fox-groom",X.onBeforeCompile=(A,R)=>{const V=A.fragmentShader;S.onBeforeCompile(A,R),A.fragmentShader=(a?A.fragmentShader:V).replace("#include <normal_fragment_begin>",`#include <normal_fragment_begin>
normal *= faceDirection;`).replace("#include <opaque_fragment>",`
        float silk=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        outgoingLight += (.12*diffuseColor.rgb + vec3(.072,.043,.021))*silk;
        #include <opaque_fragment>`),a||(A.fragmentShader=`varying vec3 foxRest;
`+A.fragmentShader.replace("#include <map_fragment>",`
        #include <map_fragment>
        float whiteGuard=smoothstep(.303,.316,foxRest.z)*(1.-smoothstep(.725,.746,foxRest.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.57,.43,.33),whiteGuard*.88);`))},Dt(t,P,X,a?"FoxTailAndSleeveFur":"FoxCombedGuardHair")}function Uo(){const t=document.createElement("canvas");t.width=t.height=192;const e=t.getContext("2d");e.fillStyle="#000",e.fillRect(0,0,192,192),e.strokeStyle="#bcbcbc",e.fillStyle="#969696",e.lineWidth=2.2;for(const s of[0,96,192])for(const r of s===96?[96]:[0,192]){e.save(),e.translate(s,r);for(let f=0;f<4;f++)e.rotate(Math.PI/2),e.beginPath(),e.moveTo(0,8),e.bezierCurveTo(-24,16,-15,36,0,53),e.bezierCurveTo(15,36,24,16,0,8),e.fill(),e.beginPath(),e.moveTo(6,6),e.bezierCurveTo(41,8,50,41,29,44),e.bezierCurveTo(12,44,18,21,30,29),e.stroke(),e.beginPath(),e.moveTo(0,64),e.lineTo(6,71),e.lineTo(0,78),e.lineTo(-6,71),e.closePath(),e.fill();e.restore()}const a=new po(t);return a.wrapS=a.wrapT=ht,a}function Vo(t,e){const a=t.material,s=a.clone(),r=Uo(),f=t.skeleton.bones.findIndex(p=>p.name==="tail_independent_trial");return s.customProgramCacheKey=()=>a.customProgramCacheKey()+"-fox-jacquard",s.onBeforeCompile=(p,d)=>{a.onBeforeCompile(p,d),p.uniforms.foxDamask={value:r},p.uniforms.guardGrain={value:e},p.uniforms.tailId={value:f},p.vertexShader=`uniform float tailId; varying float isBrush; varying vec3 vestRest;
`+p.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
vestRest = position;isBrush=1.-step(.5,abs(skinIndex.x-tailId));`),p.fragmentShader=`uniform sampler2D guardGrain; varying float isBrush; uniform sampler2D foxDamask; varying vec3 vestRest;
`+p.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
        float wine = smoothstep(.018,.092,diffuseColor.r-2.3*diffuseColor.g) *
          smoothstep(.026,.074,vestRest.y) * (1.-smoothstep(.16,.205,abs(vestRest.x)));
        vec2 clothUV = vec2(vestRest.x+.15*vestRest.z,vestRest.y-.13*vestRest.z);
        float petal = texture2D(foxDamask,clothUV*vec2(20.,17.)).r;
        vec3 ruby = vec3(.164,.021,.016) * (.48 + diffuseColor.r * 2.55);
        diffuseColor.rgb = mix(diffuseColor.rgb,ruby,wine*.48);
        diffuseColor.rgb += wine*(petal-.1)*vec3(.039,.012,.007);
        // 背面烘焙有不连续的亮斑，按尾骨和裤筒区间分别恢复原画的栗红、奶白与深棕。
        float tailMask=smoothstep(.12,.92,isBrush);
        vec2 brushUV=vec2(vestRest.x-.57*vestRest.y-.77*vestRest.z,vestRest.y+.21*vestRest.z);
        float guard=texture2D(guardGrain,brushUV*vec2(3.3,.33)).r-.5;
        float tip=1.-smoothstep(-.69,-.58,vestRest.y+.11*vestRest.x-.038*guard);
        vec3 pigment=mix(vec3(.41,.087,.022),vec3(.80,.61,.435),tip);
        diffuseColor.rgb=mix(diffuseColor.rgb,pigment*(.90+.5*guard),.86*tailMask);
        float pants=(1.-tailMask)*(1.-smoothstep(-.16,-.025,vestRest.y))*smoothstep(-.87,-.755,vestRest.y)
          *(1.-smoothstep(.225,.271,abs(vestRest.x)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.042,.027,.020),pants*.94);
        float arms=smoothstep(.222,.29,abs(vestRest.x))*smoothstep(-.105,-.044,vestRest.y)*
          (1.-smoothstep(.12,.157,vestRest.y))*(1.-tailMask);
        diffuseColor.rgb*=1.+arms*guard*.32;`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor,.75-.28*petal,wine);`)},t.material=s,()=>{t.material=a,s.dispose(),r.dispose()}}function _o(t){const e=[],a=[],s=[],r=[[-.00583,.32735,.36753,.7137,.1479,.1384,0],[-.00483,.27105,.36641,.5952,.0028,.402,0],[-.00382,.21173,.36386,.3076,0,.6893,.0031],[-.00282,.14136,.35785,.0184,0,.6802,.3014]],f=["mixamorigSpine1","mixamorigSpine2","mixamorigSpine","mixamorigHips"].map(l=>t.skeleton.bones.findIndex(n=>n.name===l));if(f.some(l=>l<0))return;for(const[l,n,o,...x]of r)for(const b of[new re(.01,16,9).scale(1,1,.44),new pe(.0098,.00145,6,20).translate(0,0,.0022),new pe(.0064,54e-5,4,16).translate(0,0,.0034)]){b.translate(l,n,o+.0014);for(let h=0;h<b.attributes.position.count;h++)a.push(...f),s.push(...x);e.push(b)}const p=["mixamorigSpine2","mixamorigLeftShoulder","mixamorigLeftArm","mixamorigLeftForeArm"].map(l=>t.skeleton.bones.findIndex(n=>n.name===l));if(p.every(l=>l>=0))for(const[l,n,o,...x]of[[.22943,.31931,.23771,.0408,.0237,.9173,.0182],[.23445,.29015,.23819,.0212,.0134,.9301,.0353]]){const b=[new Ae(.031,.003,.003).translate(0,.011,0),new Ae(.031,.003,.003).translate(0,-.011,0),new Ae(.003,.021,.003).translate(-.014,0,0),new Ae(.003,.021,.003).translate(.014,0,0),new Ae(.019,.002,.003).translate(-.006,0,.001)];for(const h of b){h.rotateZ(.34).rotateY(.23).translate(l,n,o+.0026);for(let m=0;m<h.attributes.position.count;m++)a.push(...p),s.push(...x);e.push(h)}}const d=xe(e);e.forEach(l=>l.dispose()),d.setAttribute("skinIndex",new ue(a,4)),d.setAttribute("skinWeight",new G(s,4));const i=new Q({color:13339203,metalness:.59,roughness:.32,emissive:3676416});return Dt(t,d,i,"FoxRolledBrassButtons")}function Yo(t,e){var i;let a,s;t.traverse(l=>{const n=l;n.isSkinnedMesh&&(n.material.name==="Fox fur, eyes and muzzle"&&(a=n),n.material.name==="Baked"&&(s=n))});const r=[],f=Xo();r.push(()=>f.dispose());const p=(i=a==null?void 0:a.material.map)==null?void 0:i.image,d=((p==null?void 0:p.width)??1536)<=768;return a&&r.push(Po(a,f),Ct(a,d)),s&&(r.push(Vo(s,f),_o(s)),e||r.push(Ct(s,d,!0))),()=>{for(const l of r.reverse())l==null||l()}}function Eo(t,e,a,s,r){const f=t.skeleton.bones.findIndex(x=>x.name===(e||a?"head":"SeatedHeadPivot"));if(f<0)return;const p=new De;p.name=e?"MageMouth":"RogueMouth",p.matrixAutoUpdate=!1,p.matrix.multiplyMatrices(t.skeleton.boneInverses[f],t.bindMatrix),p.matrix.multiply(new ut().makeTranslation(e?-.003:.0034,e?.6818:.7024,(e?.101:-.447)+a)),p.visible=!1;const d=[],i=e?.0052:.0063;for(const x of[-1,1])for(let b=0;b<3;b++){const h=new re(1,16,12),m=h.attributes.position,g=[],c=x*i*(b+.5);for(let u=0;u<m.count;u++){const v=m.getX(u),k=m.getY(u),w=m.getZ(u),y=(.35+.65*Math.max(0,w))*(1-.17*b)*(1-.55*Math.max(0,k)),C=F.smoothstep(Math.abs(v),.54,.96),M=e?y:(.53+.47*Math.max(0,w))*(1-.28*b)*(.24+.76*F.smoothstep(-k,-.36,.86))*(1-.3*C);g.push(M,M,M),m.setXYZ(u,Math.sign(v)*Math.pow(Math.abs(v),e?.54:.42)*i*(e?.514:.523),Math.sign(k)*Math.pow(Math.abs(k),e?.55:.48)*(e?.005:.0043),w*.002)}h.setAttribute("color",new G(g,3)),h.rotateY(e?x*.18*b:Math.atan(38*c)),h.rotateZ(x*(.026+.038*b)),h.translate(c,(e?-65e-5+56e-5*b+.06*c:-35e-5+57e-5*b)+12e-5*x,-19*c*c-(e?.11*c:0)),d.push(h)}const l=new J(xe(d),new Fe({vertexColors:!0,color:e?9465168:11373428}));l.name="UpperTeeth";for(const x of d)x.dispose();const n=l.material.color.clone(),o=new J(new re(1,24,12),new Fe({color:e?4594967:6168614}));return o.name="Tongue",o.scale.set(.015,.005,.009),p.add(l,o),t.skeleton.bones[f].add(p),{update(){p.visible=s.x>.0016,l.material.color.copy(n).multiplyScalar(.09+(e?.82:.69)*F.smoothstep(s.x,.002,e?.007:.01)),o.position.set(0,-.0058-.71*s.x,-.009-.025*r.x),o.rotation.x=-.1+5*s.x},dispose(){p.removeFromParent();for(const x of[l,o])x.geometry.dispose(),x.material.dispose()}}}const Tt=`
  #ifndef ROGUE_LIP_EDGE
  #define ROGUE_LIP_EDGE
  float rogueLipEdge(float offset,float opening){
    // 双峰向唇珠靠拢，让上缘从唇峰平缓落到口角。
    vec2 peaks=(offset-vec2(-.0074,.0074))/.0065;
    float bow=dot(exp(-peaks*peaks),vec2(1.));
    float side=abs(offset);
    float corner=(1.-smoothstep(.001,.005,opening))*smoothstep(.018,.030,side);
    return .0082+.0024*bow-.0068*smoothstep(.010,.033,side)-.0026*corner;
  }
  #endif
`,Se=[[36,905,165,32,935,183,13,951,204,-17,949,208,-45,939,211,-57,919,223,-61,893,230,-57,868,216,-47,847,176],[26,911,173,15,933,200,-5,939,208,-29,932,210,-47,915,221,-56,883,231,-62,859,215,-80,835,207,-106,817,195,-143,815,166,-176,816,121,-191,799,99],[6,944,205,-15,954,203,-42,953,182,-66,941,168,-82,925,166,-103,894,165,-130,877,126,-163,875,111,-190,885,76,-207,899,47],[-6,963,169,-43,967,161,-79,955,163,-101,933,160,-118,904,150,-134,882,123,-148,874,110],[-9,970,167,-39,982,152,-70,979,129,-96,962,108,-112,947,103],[27,909,173,40,933,185,32,960,180,8,975,173,-25,984,159,-58,984,136,-82,975,110],[37,923,169,60,947,160,74,956,142,87,951,122,81,927,126,64,914,153,47,907,163],[46,899,158,76,913,149,110,909,131,136,897,111,163,880,94,168,870,78],[42,903,160,71,904,157,98,890,162,109,865,159,122,842,154,147,819,143,173,801,119,193,783,94],[62,903,151,89,902,157,116,890,150,141,876,129,164,861,109,176,840,93,200,817,74],[-48,888,218,-64,860,211,-89,838,204,-116,825,195,-147,824,166,-173,823,126,-188,806,108,-190,781,94,-172,764,70],[-61,841,199,-86,813,176,-100,792,166,-120,775,160,-149,769,158,-169,756,152,-169,737,139,-157,719,125,-141,712,113],[-82,790,144,-110,758,126,-111,735,113,-101,711,112,-102,681,115,-123,664,99,-150,647,85,-171,625,66,-169,604,43],[-161,771,150,-184,780,121,-184,798,110,-162,809,120,-132,816,145],[143,816,138,158,782,88,149,753,52,136,735,42,157,708,31,169,683,28,165,657,32],[154,816,96,175,802,94,189,775,98,181,753,70,201,729,25,215,702,-11,196,677,-42,171,660,-75],[72,908,147,97,926,118,122,918,103,145,905,78],[-61,951,160,-85,949,166,-112,940,139,-134,927,110,-154,908,93,-157,886,95],[-80,944,153,-102,945,134,-130,938,104,-151,923,83,-162,908,76],[-19,938,205,-40,921,216,-52,893,232,-52,870,224,-37,853,199,-37,842,184],[-117,934,117,-96,959,88,-103,960,42,-130,947,-6,-113,926,-46,-104,908,-75,-108,882,-98,-66,861,-105],[-121,938,104,-141,945,61,-161,927,16,-157,902,-21,-143,884,-31,-133,867,-61,-106,871,-93],[-138,926,86,-150,911,40,-140,886,12,-125,859,-13,-114,842,-49,-127,823,-80,-103,787,-96,-121,755,-139],[-159,853,83,-170,847,41,-158,826,5,-144,805,-22,-124,771,-42,-116,739,-69,-171,705,-93,-170,676,-117],[-149,810,65,-161,778,39,-149,740,9,-141,697,-9,-162,662,-4,-175,639,18],[-147,770,10,-158,726,-27,-160,675,-48,-166,635,-59,-158,575,-80],[30,950,174,45,974,140,57,978,96,62,975,55,75,964,32,110,945,-2],[42,932,167,74,953,136,91,960,107,81,963,57,98,952,14,124,928,-20,127,897,-44,98,866,-70],[50,922,162,81,940,128,89,944,85,95,938,47,112,928,8,130,907,-27,130,872,-48,132,841,-74,106,822,-107],[54,907,156,82,921,126,128,922,83,147,903,43,143,889,9,132,894,-22],[123,894,135,149,880,95,161,867,55,159,863,10,178,848,-26,184,823,-44],[152,844,100,178,824,66,199,808,18,196,784,-29,170,758,-70,158,740,-115],[165,807,81,181,793,23,188,776,-31,170,755,-76,114,717,-101,57,673,-138],[188,771,6,158,736,-36,130,696,-63,116,663,-92,100,627,-122,116,576,-144],[55,950,121,42,971,115,24,979,101,-4,982,101,-31,981,114,-68,974,113,-99,962,78],[58,930,113,48,963,125,15,977,143,-14,979,152,-36,975,155,-72,974,118],[46,936,149,29,965,167,-15,975,164,-43,970,156,-79,949,147],[27,976,155,45,972,143,56,983,119,57,983,89,44,990,66,23,990,62,-7,976,69,-45,966,61,-68,972,65,-96,959,89],[29,975,146,49,985,122,48,989,97,25,991,85,-11,981,88,-54,966,79,-87,960,86,-101,951,104],[3,982,159,-20,989,140,-41,990,117,-73,980,99,-97,959,103],[67,969,109,78,972,72,67,968,40,40,976,26,9,974,32,-19,967,40,-52,961,38,-83,964,44,-101,957,65],[79,972,79,81,957,46,58,971,20,28,975,9,-9,965,19,-43,960,21,-68,960,13,-107,963,16],[75,964,13,48,971,-2,16,970,1,-23,958,6,-56,957,-2,-86,959,-4,-111,962,8],[74,960,1,39,962,-19,0,948,-13,-35,945,-19,-65,952,-26,-97,938,-18],[66,947,-16,35,935,-38,-12,935,-37,-48,936,-50,-79,947,-42],[68,926,-35,42,907,-58,6,927,-61,-32,928,-67,-58,935,-64],[75,923,-54,45,895,-73,9,913,-83,-23,919,-88,-51,923,-80],[66,958,139,88,919,125,108,928,99,116,925,62,113,927,24,124,912,-11],[61,970,123,83,970,98,98,937,63,92,945,37,79,962,9,93,952,-13],[-52,902,207,-47,928,212,-24,953,212,5,949,203,31,940,187,42,928,178],[42,925,161,17,952,200,-15,944,217,-42,921,219,-49,892,232,-43,877,221,-35,860,205,-41,845,195],[-14,970,165,-35,967,173,-65,952,179,-86,928,179,-102,912,176,-139,910,156,-166,918,128],[71,901,152,101,896,159,125,870,154,150,853,142,174,845,120,196,853,86],[86,888,144,110,858,158,137,837,140,169,818,112,181,800,96,178,765,77,160,742,64,149,720,50,159,695,30],[148,826,123,168,811,124,187,771,97,184,744,72,164,710,55,160,682,48,173,657,38,183,631,31,169,614,43],[-99,792,138,-132,775,157,-152,750,146,-150,729,148,-132,701,142,-131,679,117,-153,654,96,-177,648,77,-199,656,61],[-148,761,132,-165,736,130,-172,709,119,-186,683,93,-214,667,61,-236,673,42,-244,685,29],[-151,724,121,-172,706,111,-184,673,96,-213,650,61,-239,651,32],[-61,854,164,-74,827,154,-86,803,153,-99,788,158,-123,777,166,-146,772,164,-159,753,150],[-72,843,144,-83,820,152,-90,798,152,-85,784,149,-83,775,145,-87,769,133,-97,765,109,-105,754,87],[69,905,156,82,890,163,89,873,169,94,854,164,103,837,159,123,822,160,150,806,142,171,788,124],[81,896,140,97,877,152,101,854,155,113,838,156,133,824,149,151,817,137],[-29,870,174,-25,882,176,-29,906,200,-45,926,224,-60,933,216],[-20,873,175,-18,887,178,-23,906,195,-39,923,221,-53,941,219,-69,948,187],[-13,875,173,-9,890,178,-14,908,194,-30,928,216,-52,938,213],[-6,872,172,-2,882,172,-2,896,181,-7,914,198,-26,933,218,-44,941,210],[2,878,168,8,887,176,5,902,189,0,919,202,-18,935,218,-43,941,212],[10,881,165,15,892,174,9,910,190,6,924,205,-17,940,217,-36,947,208],[19,882,164,24,894,173,21,911,188,15,928,204,-2,938,211,-19,944,206],[26,882,164,34,894,171,35,909,184,28,925,200,7,940,212,-8,942,205],[34,873,164,44,891,168,43,908,176,40,926,187,29,937,195],[-34,933,193,-45,916,222,-48,896,230,-43,876,225,-32,858,213,-26,840,205,-32,825,195],[-27,931,187,-44,914,219,-51,892,227,-45,873,220,-36,859,213,-31,842,207]];function Do(t,e,a,s){const r=[],f=[],p=[],i=new ve(t<0?8930603:10045484),l=[[0,-5,.48],[.29,-4,.53],[.49,1,.93],[.62,-1,.67],[.76,0,.72],[.87,3,1.16],[.96,2,1],[1,-2,.83],[.94,-7,.64],[.65,-12,.6],[0,-14,.5]];for(const[o,[x,b,h]]of l.entries())for(let m=0;m<64;m++){const g=m*Math.PI*2/64,c=x*Math.cos(g),u=x*Math.sin(g),v=F.smoothstep(-u,.23,.85),k=F.smoothstep(-c,.16,.84)*(1-v),w=1-F.smoothstep(o,6,9),y=Math.exp(-(((c+.12-.52*u)/.14)**2+((u-.42)/.28)**2)),C=Math.exp(-(((c+.39)/.19)**2+((u+.12)/.21)**2)),M=Math.exp(-(((c+.06)/.33)**2+((u+.09)/.33)**2)),z=w*(1-v)*(2.5*y+4*C-1.6*M),L=.001+.016*c*(1+.19*u)+.004*u-.006*k,B=b*(1-.73*v)*(1-.76*k)+z,P=F.smoothstep(o,7,10)*(1-v);r.push(e+t*(L-.023*P),a+.045+.026*u,s+.004+.004*u-.56*L+.001*B-.004*v-.008*k+.019*P);const S=(h*(1-v)+.94*v)*(1-.24*k)+.054*z;if(f.push(i.r*S,i.g*S,i.b*S),o){const X=o*64+m,A=o*64+(m+1)%64;t>0?p.push(X-64,X,A,A,A-64,X-64):p.push(X-64,A,X,A,X-64,A-64)}}const n=new ie;return n.setAttribute("position",new G(r,3)),n.setAttribute("color",new G(f,3)),n.setIndex(p),n.computeVertexNormals(),n}function To(t){const e=new De;e.name="RogueHammeredGoldHoops";const a=[],s=[],r=new Q({color:11103524,roughness:.37,metalness:.77,emissive:2561029,emissiveIntensity:.14}),f=[];for(const x of[-1,1]){const b=x*(x>0?.108:.093),h=x>0?.704:.7,m=(x>0?.102:.109)-(t?.62:0);s.push(Do(x,b,h,m));const g=new de([new Y(b,h+.024,m+.002),new Y(b+.013*x,h+.014,m+.012),new Y(b+.015*x,h-.012,m+.017),new Y(b+.004*x,h-.027,m+.006),new Y(b-.014*x,h-.016,m-.015),new Y(b-.016*x,h+.007,m-.019)],!0),c=g.points[0],u=40,v=8,k=new Ue(g,u,.00245,v,!0),w=k.getAttribute("position"),y=new Y;for(let M=0;M<=u;M++){const z=g.getPointAt(M/u),L=.79+.52*(1-F.smoothstep(z.y,h-.017,h+.019));for(let B=0;B<=v;B++){const P=M*(v+1)+B;y.fromBufferAttribute(w,P).sub(z).multiplyScalar(L).add(z),w.setXYZ(P,y.x,y.y,y.z)}}k.computeVertexNormals(),k.translate(-c.x,-c.y,-c.z);const C=new J(k,r);C.name=x<0?"RogueHoopLeft":"RogueHoopRight",C.position.copy(c),a.push(C),e.add(C),f.push(new re(.0052,12,8).scale(.92,1.12,.74).translate(b,h+.024,m+.003)),f.push(new pe(.004,.001,5,14).rotateY(x*.34).translate(b,h+.024,m+.006))}const p=xe(f);for(const x of f)x.dispose();const d=new J(xe(s),new Q({vertexColors:!0,roughness:.76}));for(const x of s)x.dispose();d.name="RoguePinnae",e.add(d);const i=new J(p,r);i.name="RogueFixedStuds",e.add(i);const l=new Y,n=new Ie,o=[new fe,new fe];return{root:e,update(x,b,h){l.set(0,-1,0).applyQuaternion(n.copy(h).invert());const m=Math.ceil(x*120),g=x/m;for(let c=0;c<a.length;c++){const u=a[c],v=o[c],k=c===0?-1:1,w=F.clamp(-l.z*.72-k*.16*Math.tanh(b),-.31,.31),y=F.clamp(l.x*.68,-.16,.16);for(let C=0;C<m;C++)v.x+=((w-u.rotation.x)*218-v.x*11)*g,v.y+=((y-u.rotation.z)*192-v.y*12)*g,u.rotation.x+=v.x*g,u.rotation.z+=v.y*g,Math.abs(u.rotation.x)>.31&&(u.rotation.x=Math.sign(u.rotation.x)*.31,v.x*u.rotation.x>0&&(v.x=0)),Math.abs(u.rotation.z)>.16&&(u.rotation.z=Math.sign(u.rotation.z)*.16,v.y*u.rotation.z>0&&(v.y=0))}},dispose(){e.removeFromParent(),d.geometry.dispose(),d.material.dispose();for(const x of a)x.geometry.dispose();p.dispose(),r.dispose()}}}const tt=[[-44,968,-12,-86,918,-95,-118,846,-128,-97,796,-155,-52,759,-189,-39,702,-215,-71,650,-210,-63,603,-196],[9,974,9,-28,940,-78,-76,876,-132,-57,812,-155,-15,766,-187,-23,704,-193,-62,676,-217,-54,631,-213],[45,957,-14,12,901,-114,-17,852,-146,6,798,-167,57,751,-196,38,703,-191,3,656,-209,18,610,-211],[79,932,-16,59,900,-105,28,843,-140,55,783,-173,96,747,-197,119,697,-175,88,646,-164,65,612,-169],[98,893,-49,92,843,-116,121,801,-134,148,742,-139,130,682,-156,107,634,-156],[-127,885,-64,-142,824,-119,-125,769,-150,-94,717,-180,-104,657,-196,-134,616,-160,-108,571,-178],[-12,886,-116,7,839,-145,-21,785,-173,-64,745,-191,-65,692,-218,-22,651,-207,-16,602,-214,8,572,-209],[76,856,-106,84,807,-145,55,761,-189,21,721,-194,39,677,-185,80,629,-186,61,579,-206]];function qo(t,e,a){const s=a*4,r=new Float64Array(s+1),f=new Y,p=new Y,d=new Y,i=new Y,l=new Y;for(let n=0;n<=s;n++){const o=n/s;t.getPoint(o,p),d.crossVectors(e,t.getTangent(o,l)).normalize(),n&&(r[n]=r[n-1]+.42/s+p.distanceTo(f)*2+.47*i.angleTo(d)),f.copy(p),i.copy(d)}return function(o,x){if(o===0||o===1)return o*x;const b=x*s,h=Math.floor(b),g=(h===s?r[h]:F.lerp(r[h],r[h+1],b-h))*o;let c=0,u=s;for(;u-c>1;){const v=c+u>>1;r[v]<g?c=v:u=v}return(c+(g-r[c])/(r[u]-r[c]))/s}}function jo(t,e){const a=[],s=[],r=[],f=[],p=[],d=new Y(0,0,1),i=new Y,l=new Y,n=new Y,o=new Y,x=new ve,b=new Y,h=[[-164,742,-63,-187,764,-51,-205,773,-38,-216,765,-28,-219,746,-26,-216,724,-21,-206,709,-11,-195,693,-4],[-152,807,125,-182,797,95,-208,789,80,-232,774,74,-247,756,67,-243,740,65,-228,725,60,-212,713,66,-198,695,71,-203,676,58,-224,660,44],[-167,798,107,-188,792,93,-211,782,81,-236,766,72,-240,749,70,-225,731,69,-205,719,78,-192,705,88,-185,684,95],[-184,787,74,-210,784,63,-234,769,58,-251,754,55,-241,732,51,-217,716,47,-204,703,50,-204,685,43],[-46,922,208,-64,910,221,-80,892,215,-92,870,202,-112,860,187,-140,863,161,-164,871,119,-191,884,83],[-40,931,213,-61,920,221,-81,897,212,-98,877,196,-121,869,172,-143,871,146,-164,881,106],[-76,915,166,-87,900,194,-97,879,197,-115,856,182,-136,847,159,-163,842,121,-173,833,109],[33,904,163,36,922,177,32,940,192,15,952,206,-7,958,210,-34,953,204,-55,938,202,-72,919,185],[46,904,155,50,923,166,46,942,175,33,955,189,17,963,195,-11,970,188,-38,965,168],[49,908,158,64,927,161,67,946,151,60,961,138,39,973,127,12,979,117],[-115,886,148,-102,909,167,-91,930,172,-78,947,174,-56,962,172,-32,966,159]],m=[[43,901,163,43,909,192,28,920,213,7,925,225,-17,921,231,-35,909,232,-49,890,224,-56,873,211,-57,854,198,-54,838,187,-63,824,173],[34,898,166,31,905,197,16,911,216,-3,912,221,-20,904,224,-34,892,220,-46,877,208,-52,860,195,-50,845,186],[52,906,159,45,925,199,21,949,214,-12,955,230,-46,945,239,-69,921,237,-78,892,225,-98,870,212,-130,858,191,-162,853,159,-183,842,124],[38,911,148,52,912,170,70,905,182,84,891,187,94,870,188,108,851,181,130,837,170,149,830,152,172,823,117,181,803,86,174,784,69],[-57,939,181,-91,934,192,-111,914,192,-136,901,175,-161,899,149,-188,901,110,-212,915,77],[-35,962,154,-59,952,196,-72,932,214,-85,911,218,-103,896,207,-132,893,183,-162,901,144,-180,917,94,-178,932,58],[16,972,134,41,969,160,58,954,170,64,939,173,65,919,175,59,905,170,49,892,155],[56,937,163,79,938,157,102,922,145,123,897,128,144,880,105,162,870,75,166,849,39,150,827,10],[-89,917,188,-116,915,168,-147,908,142,-166,888,117,-176,867,78,-191,853,47,-199,837,17,-190,810,0],[99,839,158,121,824,143,132,803,126,124,780,125,111,760,135,100,747,143,90,743,148,83,749,153],[110,839,146,133,821,127,143,797,109,138,776,105,123,756,119,112,743,132,103,740,137],[-122,837,147,-150,824,126,-158,805,105,-144,789,109,-128,778,125,-114,767,137,-107,754,141,-110,743,134],[-70,891,177,-98,870,171,-130,849,147,-160,842,123,-188,826,103,-202,802,86,-193,779,78,-174,773,83,-163,783,90],[-96,861,162,-124,839,150,-151,820,129,-183,808,113,-216,788,91,-222,763,71,-212,746,62,-195,740,64],[-134,810,126,-161,792,110,-192,779,96,-213,757,81,-219,726,68,-206,700,58,-187,697,64,-173,680,57],[79,921,113,110,913,109,136,895,101,154,878,94,179,862,83,192,837,64,189,816,53,175,805,49],[150,852,81,169,832,79,191,815,68,200,792,50,189,775,38,174,760,38,165,737,35,180,718,32,199,720,32],[174,814,58,196,794,46,201,774,27,188,753,17,176,729,12,186,704,9,207,685,9,204,667,10]],g=Array.from({length:15},(L,B)=>{const P=(B-7)/7,S=P*3.4,X=[];for(let A=0;A<=16;A++){const R=A/16,V=933-(544+42*Math.cos(S*2)+26*Math.sin(B*4))*R+55*Math.sin(Math.min(1,R*3.6)*Math.PI),D=P*1.17+.15*Math.sin(13*R+S)+.064*Math.sin(23*R+B*.43)+.045*Math.cos(18*R+B),U=25+162*F.smoothstep(R,0,.34)-32*F.smoothstep(R,.66,1),_=12*Math.sin(13*R+S+1.3)+9*Math.cos(B*3);X.push(U*Math.sin(D)-12,V,-(U+_)*Math.cos(D)-108*F.smoothstep(R,.31,.86))}return X}),c=[-1,1].flatMap(L=>Array.from({length:9},(B,P)=>{const S=P/8,X=L*.7+P*.89,A=[];for(let R=0;R<=12;R++){const V=R/12,D=V*2.48-.95+.17*S+.12*(1-V)**4,U=Math.sin(10*V+X),_=F.smoothstep(V,.38,1),T=160+19*Math.sin(Math.PI*V)+7*U-49*S*S*(1-_)+(L<0?12:0),j=L*(T*Math.cos(D)+9*Math.sin(6*V+X)),E=790+149*S+22*(1-S)*(1-F.smoothstep(V,0,.29))+13*Math.sin(8*V+X*.5)-_*(196+76*S)+10*U,q=-T*Math.sin(D)+22*(1-V)-22*_;A.push(j,E,q)}return A}));c.push([-134,821,96,-163,792,71,-177,759,39,-168,728,36,-158,701,48,-166,671,41,-159,640,21,-131,623,32],[-143,819,70,-181,794,45,-188,764,18,-173,734,6,-167,701,20,-179,673,16,-166,635,10,-145,615,24],[127,844,92,151,811,78,154,778,70,145,751,64,140,721,64,147,697,58,150,673,41,136,646,28,126,629,15],[144,821,65,160,795,49,169,761,39,163,734,33,157,710,29,165,685,17,160,658,3,143,639,-11]);const u=Se.length+tt.length+h.length+m.length,v=u+g.length,k=[[42,933,139,33,920,165,16,912,173,-9,908,169,-32,900,166,-52,886,163,-58,869,151]];for(const[L,B]of[...Se,...tt,...h,...m,...g,...c,...k].entries()){const P=L>=v+c.length,S=!P&&L>=v,X=!P&&L>=u,A=X?-1:L-Se.length-tt.length-h.length,R=!X&&L>=Se.length+tt.length,V=!R&&L>=Se.length,D=[];for(let $=0;$<B.length;$+=3){const te=B[$],ne=B[$+1],he=B[$+2],K=F.smoothstep,ce=K(te,64,90)*(1-K(te,134,176))*K(ne,666,716)*(1-K(ne,779,828))*K(he,54,108),me=P?0:(1-K(Math.abs(te-9),34,72))*K(ne,818,856)*(1-K(ne,885,932))*K(he,108,163);D.push(new Y(te+34*ce,ne+10*ce+5*me,he-73*ce-27*me-(t?620:0)).multiplyScalar(.001))}const U=new de(D),_=L>=20&&L<34,T=L>=37&&L<49;S?d.set(B[0]<0?-1:1,.24,-.27).normalize():X?d.set(Math.sin((L-u-7)*.16),0,-Math.cos((L-u-7)*.16)):V?d.set(0,0,-1):T?d.set(0,1,0):_?d.set(L<26?-1:1,0,0):d.set(0,0,1);const j=L>=Se.length-15&&L<Se.length-11,E=e&&!j?18:30,q=(R?L-8:L>=Se.length-11?L-4:L)*2.4,I=!R&&!V&&L>=Se.length-2,W=!R&&!V&&L>=Se.length-11&&!I,Z=P?.012:S?.022:X?.025:A>=0?[.017,.008,.022,.01,.014,.016,.01,.012,.011,.012,.009,.014,.019,.016,.015,.013,.015,.012][A]:R?.0068:V?.019:j?.0062:W?.0054+.0016*Math.sin(q):I?.0047:L>=49?L<52?.005:.0036:T?.01:L===26?.005:L===19||L===13?.004:L>=34?.013:_?.009:L>=11?.0049:.007,H=S&&L%2===0||R||X&&L%3===0||A>=0||!V&&!W&&!I&&!j&&!T&&L<20,O=qo(U,d,E),oe=A>=12&&A<=14,ee=A===3,se=oe?e?3:4:e?H?4:3:H?7:5;for(let $=0;$<se;$++){const te=(X||oe||ee)&&$===0,ne=e?3:3+L%2,he=te?e?6:12:$===0?5:$>=3?1:2,K=[0,-.78,.64,-.38,1.13,-1.14,.43][$],ce=$<3?[.81,.26,.21][$]:Math.min(.061,(35e-5+12e-5*Math.sin(q+$))/Z);x.setHex([4266768,3348497,6236951,8601633,7418907,6630934,9128228][$]);for(let me=0;me<=E;me++){const le=me/E,ke=H&&$>=3,N=O(le,ke?.91+.08*Math.sin(q+$*1.76):1);U.getPoint(N,n),U.getTangent(N,i),S&&d.set(n.x,.46*(n.y-.786),n.z+(t?.62:0)).normalize(),l.crossVectors(d,i),oe&&me>0&&(l.lengthSq()<.06&&l.copy(o).addScaledVector(i,-o.dot(i)),l.dot(o)<0&&l.negate()),l.normalize(),o.copy(l);const Le=Math.sin(Math.PI*N),Re=ke?1-F.smoothstep(le,.67,1):1,Ve=(A===0?1-.72*F.smoothstep(N,.65,.97):1)*Z*(.055+.945*Math.pow(Le,.6))*(1-.72*N**5)*(.08+.92*Re),Te=(oe?.76:ee?.81:1)*(Ve*(K+(j?.21:.37)*Math.sin(N*10+q+$))+K*(I||W||j?.003:.008)*N**2);if(W){n.x+=.012*Math.sin(N*4.2)*(1-N);const Ce=1-F.smoothstep(N,.05,.26);n.y+=(.006+.004*Math.cos(q))*Math.pow(1-N,3)+.016*Ce,n.z+=.005*Math.sin(N*Math.PI)-.012*(1-F.smoothstep(N,.12,.43))}const Ne=-(W?.009*F.smoothstep(N,.46,.78):0)+($<3?.002:.005)*Le-.007*(1-N)**5-.003*N**6;for(let Ce=0;Ce<=he;Ce++){const _e=Ce/he*2-1,ze=te?_e+.12*(1-_e*_e)*Math.sin(N*7+q+_e*2):_e,Ye=te?Math.abs(Math.sin(ne*Math.PI*Ce/he)):1,Ke=ee&&te?(1-Ye)*Le*(1-ze*ze):0,Qe=Math.sqrt(Math.max(0,1-ze*ze));if(b.copy(n).addScaledVector(l,Te+Ve*ce*ze),b.addScaledVector(d,Ne+Ve*ce*Qe*(.3+.12*Ye-.075*Ke)),ke){const ye=Math.sin(Math.PI*le);b.addScaledVector(l,ye*(.0045*Math.sin(q+$*3.7+5*N)+.0018*Math.sin(17*N+$)));const at=Ve*.34*Math.sqrt(Math.max(0,1-K*K));b.addScaledVector(d,at+ye*(.0018+.0016*Math.sin(N*8+q+$)))}const Ze=(1-.24*Ke)*(P?.39:X?.68+.16*Math.sin(q):A>=0?.94:W?.84+.17*Math.sin(q):I?.76:j?.71:1)*(.74+.26*Qe)*(.74+.26*Ye)*(.86+.14*Math.sin(14*N+q)),qe=a.length/3;if(a.push(b.x,b.y,b.z),s.push(x.r*Ze,x.g*Ze,x.b*Ze),p.push(i.x,i.y,i.z,ze),r.push(N*N*(R?.14:V?.16:W?.035:j?.12:I?.18:T?.15:L>=11?1:.38),q+$*.27),me<E&&Ce<he){const ye=qe+he+1;f.push(qe,ye,qe+1,qe+1,ye,ye+1)}}}}}const w=e?52:88,y=e?24:40,C=a.length/3,M=F.smoothstep;for(let L=0;L<=y;L++){const B=L/y;for(let P=0;P<=w;P++){const S=P/w*2-1,X=13*B+3.4*S,A=S*1.34+.12*Math.sin(X)+.075*Math.sin(19*B+S*5),R=M(B,0,.32),V=M(B,.68,1),D=28*S+.8*Math.sin(11*B+4*S),U=.038+.144*R-.064*V+.006*Math.cos(D),_=U*Math.sin(A)-.009,T=.949-.61*B+V*(.061*S*S+.022*Math.cos(16*S)+.011*Math.cos(27*S)),j=-U*Math.cos(A)-.099*M(B,.29,.71)-.018*V-(t?.62:0);a.push(_,T,j);const E=.62+.19*Math.cos(D)+.12*Math.sin(2*D+.37);if(s.push(.044*E,.01*E,.004*E),p.push(.19*Math.cos(X),-1,-.31*(1-R),S*11),r.push(.085*B*B,.17*Math.sin(4*S)),L<y&&P<w){const q=C+L*(w+1)+P;f.push(q,q+1,q+w+1,q+1,q+w+2,q+w+1)}}}const z=new ie;return z.setAttribute("position",new G(a,3)),z.setAttribute("color",new G(s,3)),z.setAttribute("fiber",new G(p,4)),z.setAttribute("curl",new G(r,2)),z.setIndex(f),z.computeVertexNormals(),z}const ot=new WeakMap;function zt(t,e){let a=0,s=0;return(r,f)=>{const p=a-r,d=(s+t*p)/e,i=e*f,l=Math.exp(-t*f),n=Math.cos(i),o=Math.sin(i);return a=r+l*(p*n+d*o),s=l*(s*n-(e*p+t*d)*o),a}}function nn(t,e){const a=t.getObjectByName(e?"SeatedHeadPivot":"head");let s;t.traverse(c=>{const u=c;u.isSkinnedMesh&&!Array.isArray(u.material)&&u.material.name===(e?"rogue-reference-detail":"rogue-reference-surface")&&(s=u)});const r=a&&s?s.skeleton.bones.indexOf(a):-1;if(!a||!s||r<0)return{update(c,u=0){},dispose(){}};const f=jo(e,window.matchMedia("(pointer: coarse)").matches),p=new Q({vertexColors:!0,side:be,roughness:.88}),d=new Y,i=new fe;p.onBeforeCompile=c=>{c.uniforms.lockDrag={value:d},c.uniforms.tipDrag={value:i};const u=`varying vec4 fiberView; varying float lockPhase; varying vec3 curlOut; varying float fineLock; varying float portraitRim;
`,v=uo.lights_fragment_begin.replace(/RE_Direct\s*\(/g,`
      if(directLight.visible){
        // 各灯分别计算发丝反射，避免多盏灯的平均方向在两束光之间产生虚假亮斑。
        vec3 halfSum=geometryViewDir+directLight.direction;
        vec3 halfRay=halfSum*inversesqrt(max(.00001,dot(halfSum,halfSum)));
        float incident=dot(hairAxis,halfRay)+tilt;
        float primary=incident+.09;
        float secondary=incident-.15;
        float backWeight=smoothstep(-.18,.78,-dot(directLight.direction,geometryViewDir));
        vec3 frontLight=directLight.color*(1.-backWeight);
        hairShine+=frontLight*exp(-39.*primary*primary);
        hairScatter+=frontLight*exp(-14.*secondary*secondary);
        hairFill+=frontLight;
        float edge=backWeight*smoothstep(-.45,.74,dot(hairOuter,directLight.direction));
        hairBack+=directLight.color*edge*(1.-.8*abs(dot(hairAxis,directLight.direction)));
      }
      RE_Direct(`);c.fragmentShader=u+c.fragmentShader.replace("#include <lights_fragment_begin>",`
      vec3 hairShine=vec3(0.),hairScatter=vec3(0.),hairFill=vec3(0.),hairBack=vec3(0.);
      vec3 hairOuter=normalize(curlOut),hairAxis=normalize(fiberView.xyz);
      // 毛鳞片沿相邻发丝略微错开，细节随屏幕像素覆盖率衰减。
      float tilt=.042*sin(lockPhase*1.71)+.043*coarse+.021*fine;
      ${v}
    `).replace("#include <color_fragment>",`
      #include <color_fragment>
      // 横向坐标覆盖 -1 到 1。宽度不足一个像素时，逐渐让反光细丝融回栗色主束。
      float unresolved=smoothstep(.82,2.65,fwidth(fiberView.w));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.048,.013,.006),.63*unresolved);
      // 按发束相位错开纹理频率，避免不同宽度的卷面出现同样的等距条纹。
      float along=fiberView.w*(3.7+.84*sin(lockPhase))+lockPhase+.13*sin(fiberView.w*6.+lockPhase);
      // 较宽的卷面保留不等宽的暗槽，远景按屏幕导数滤除。
      float groove=sin(8.3*along+.76*sin(3.1*along)+lockPhase);
      float resolved=1.-smoothstep(.24,.68,fwidth(along));
      diffuseColor.rgb*=1.-.31*resolved*pow(.5+.5*groove,3.);
      float sub=along*2.65+.18*sin(4.7*along);
      float coarse=sin(6.283*along)*(1.-smoothstep(.17,.54,fwidth(along)));
      float fine=sin(6.283*sub)*(1.-smoothstep(.12,.52,fwidth(sub)));
      diffuseColor.rgb*=1.+.20*coarse+.13*fine;
    `).replace("#include <opaque_fragment>",`
      // 沿卷束切线展开暖色反光，重现原画从宽卷面到暗根的明暗过渡。
      vec3 viewRay=normalize(vViewPosition);
      // 主高光和暖色散射共用入射能量归一化，保留各自的光色。
      vec3 normalization=1./(hairFill+vec3(2.));
      vec3 reflectedFiber=hairShine*normalization;
      vec3 scatteredFiber=hairScatter*normalization;
      float shine=dot(reflectedFiber,vec3(.299,.587,.114));
      float scatter=dot(scatteredFiber,vec3(.299,.587,.114));
      outgoingLight+=scatteredFiber*vec3(.069,.029,.015)*(1.-unresolved)*(.78+.22*coarse);
      float rim=pow(clamp(1.-abs(dot(normal,viewRay)),0.,1.),2.4);
      outgoingLight+=vec3(.171,.082,.042)*(1.-.78*unresolved)*(.22*rim*hairFill*normalization+reflectedFiber*(.65+.50*rim))*(1.+.17*coarse+.12*fine);
      // 顶光下压缩发束的金色亮面，保留沿切线移动的暖色高光。
      float brightHair=smoothstep(.09,.48,outgoingLight.r);
      outgoingLight*=mix(vec3(1.),vec3(.87,.71,.66),brightHair);
      outgoingLight *= vec3(1.,.93,.85)/(1.+.65*max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)));
      // 发团内部吸收逆光，侧逆光沿细发透出。用发流切线调节反光连续度。
      vec3 backTint=hairBack/(hairBack+vec3(3.));
      float exposed=smoothstep(.132,.204,length(curlOut.xy));
      float transmission=exposed*(.045+.46*rim+.62*fineLock+.09*unresolved);
      outgoingLight+=vec3(1.06,.49,.20)*backTint*transmission*(1.+.24*coarse+.14*fine);
      // 原画左后侧暖光透过外缘；掠射角增强反光，正对镜头的发束仍保持栗色。
      float edgeSheen=smoothstep(.035,.46,rim)*(.55+.45*scatter);
      float warmEdge=portraitRim*edgeSheen*(.55+.45*fineLock)*(1.-.36*unresolved);
      outgoingLight+=vec3(.59,.197,.079)*warmEdge*(.84+.16*coarse);
      // 亮边内侧的大卷面保留一条较宽的次反光，避免逆光只落在零散的细丝上。
      // 显式平方避免移动端对负底数求幂时出现无效颜色。
      float bandOffset=(abs(fiberView.w)-.56)*3.9;
      float curlBand=exp(-bandOffset*bandOffset);
      float warmBand=portraitRim*curlBand*(.44+.56*shine)*(.43+.57*rim)*(1.-.54*unresolved);
      outgoingLight+=vec3(.38,.146,.064)*warmBand;
      #include <opaque_fragment>
    `),c.vertexShader=u+`attribute vec4 fiber; attribute vec2 curl; uniform vec3 lockDrag; uniform vec2 tipDrag;
`+c.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      ${qt(e)}
      fiberView=vec4(normalize(mat3(modelViewMatrix)*fiber.xyz),fiber.w);
      lockPhase=curl.y;
      // 按头骨空间估算发团朝外的方向，背光只穿过外层卷发。
      vec3 shell=vec3(transformed.x,transformed.y-.789,transformed.z+${e?".62":"0."});
      curlOut=mat3(modelViewMatrix)*shell;
      // 暖光集中在发旋至左鬓外缘，头皮、颈侧和辫根不进入这个范围。
      float leftEdge=smoothstep(.012,.095,-shell.x);
      float upperEdge=.57*smoothstep(.087,.161,shell.y)*(1.-smoothstep(.043,.102,shell.x));
      portraitRim=smoothstep(.104,.171,length(shell.xy))*max(leftEdge,upperEdge)
        *smoothstep(-.124,-.035,shell.y)*(1.-smoothstep(.176,.235,shell.y));
      // 亮栗色的细束比深色主束透光更强。
      fineLock=smoothstep(.063,.17,color.r);
      // 卷尾比发根滞后，发际短束保留原来的贴合度。
      float lag=smoothstep(.035,.82,curl.x)*(.78+.18*sin(curl.y));
      vec2 offset=mix(lockDrag.xy,tipDrag,lag);
      transformed.xy+=curl.x*(offset+.0014*vec2(sin(lockDrag.z+curl.y),cos(1.21*lockDrag.z+curl.y)));
      `)};const l=new J(f,p);l.name="RogueCurls",l.matrixAutoUpdate=!1,l.matrix.multiplyMatrices(s.skeleton.boneInverses[r],s.bindMatrix);const n=To(e);n.root.matrixAutoUpdate=!1,n.root.matrix.copy(l.matrix),a.add(l,n.root);const o=new Ie,x=new Ie,b=new Ie,h=zt(11,15),m=zt(8,12);let g=!1;return{update(c,u=0){if(l.matrixWorldNeedsUpdate=!0,l.getWorldQuaternion(b),g&&c>0&&c<.15){x.copy(o).invert().multiply(b);const v=x.w<0?-1:1;n.update(c,2*v*x.y/c,b),d.x=F.damp(d.x,-.009*Math.tanh(v*x.y/c)+.018*u,12,c),d.y=F.damp(d.y,.005*Math.tanh(v*x.x/c),9,c),i.x=F.damp(i.x,d.x,13,c),i.y=F.damp(i.y,d.y,10,c);const k=ot.get(t);if(k){const w=h(.69*d.x,c);k.set(w,m(.84*w,c))}d.z+=c*2.7}o.copy(b),g=!0},dispose(){n.dispose(),l.removeFromParent(),f.dispose(),p.dispose()}}}function qt(t){return`
  // 前额中段让出眉眼上方的留白，发根和卷束沿同一弧线抬升。
  float rise=smoothstep(.834,.950,position.y);
  float hairlineArch=smoothstep(.835,.879,position.y)*(1.-smoothstep(.88,.947,position.y));
  // 以原画眼距校准额头留白，前卷沿额骨下收而不是整体缩小头骨。
  transformed.y-=.005*hairlineArch*(1.-smoothstep(.034,.097,abs(position.x-.012)));
  float side=smoothstep(.086,.179,abs(position.x))*smoothstep(.648,.821,position.y);
  float crest=smoothstep(.899,.981,position.y);
  // 用正面原画的头顶剪影抬高发旋，向鬓角衰减以保留眉上留白。
  float crownCenter=1.-smoothstep(.070,.188,abs(position.x+.018));
  // 正前方机位确认分缝顶端偏高，而发冠中段偏窄，压低峰值并把卷面向两侧展开。
  transformed.y+=rise*(.008-.008*smoothstep(.07,.17,abs(position.x)))+crest*(.006*crownCenter-.012);
  float crownShoulder=smoothstep(.048,.121,abs(position.x))*smoothstep(.848,.907,position.y)
    *(1.-smoothstep(.934,.973,position.y));
  transformed.x+=sign(position.x)*.010*crownShoulder;
  // 收回原模型两鬓向外扩张的体积，保留非对称发旋和耳环活动空间。
  float outerCurl=smoothstep(.146,.245,abs(position.x))*smoothstep(.665,.804,position.y);
  transformed.x+=sign(position.x)*(.003*side-.017*outerCurl)-.004*rise;
  // 在共同的绑定空间收拢左鬓发，耳垂到金环下缘留出摆动空间。
  float lockDepth=position.z+${t?"0.620":"0.0"};
  // 分缝顺着右侧发束向后弯，局部降低前凸，留出主卷与侧卷之间的深色间隔。
  float partX=.053+.24*(position.y-.89);
  float partGroove=(1.-smoothstep(.004,.024,abs(position.x-partX)))
    *smoothstep(.865,.894,position.y)*(1.-smoothstep(.933,.963,position.y))
    *smoothstep(.125,.191,lockDepth);
  transformed.z-=.014*partGroove;
  transformed.x+=.006*partGroove;
  // 仅扩展左侧外层长卷，发根和耳环内侧空间保持原位。
  float leftWing=smoothstep(.138,.226,-position.x)*smoothstep(.708,.809,position.y)
    *(1.-smoothstep(.868,.936,position.y))*smoothstep(.022,.091,lockDepth);
  transformed.x-=.016*leftWing;
  // 原画刘海向外扫，带动露额轮廓，仅移动位于额骨前方的自由发梢。
  float fringeSweep=smoothstep(.169,.214,lockDepth)*smoothstep(.808,.839,position.y)
    *(1.-smoothstep(.889,.923,position.y))*(1.-smoothstep(.019,.059,abs(position.x+.033)));
  transformed.xy+=vec2(-.021,.001)*fringeSweep;
  // 右鬓压回颅骨方向，沿外侧卷束上缘过渡，内眼角、耳廓和金环位置固定。
  float templeCurl=smoothstep(.116,.177,position.x)*smoothstep(.769,.834,position.y)
    *(1.-smoothstep(.923,.977,position.y));
  transformed.x-=.014*templeCurl;
  // 只整理耳后向衣领坠落的末端，让末梢朝外回卷，避免压在耳廓和金环上。
  float rearCurlTail=smoothstep(.126,.174,position.x)*smoothstep(.563,.633,position.y)
    *(1.-smoothstep(.657,.743,position.y))*(1.-smoothstep(.035,.085,lockDepth));
  transformed+=vec3(.011,.024,-.008)*rearCurlTail;
  float tuckSide=smoothstep(.082,.113,-position.x)*smoothstep(.571,.666,position.y)
    *(1.-smoothstep(.731,.806,position.y));
  // 外层大卷保留原轮廓，靠耳的细束向后下方弯曲，辫根平滑接回肩线。
  tuckSide*=1.-smoothstep(.177,.238,-position.x);
  float earClearance=smoothstep(-.066,.094,lockDepth)*.079;
  // 两层发束在辫根前方共用退让曲面，避免金环往后摆时穿进原发帽。
  float hoopSweep=smoothstep(.083,.107,-position.x)*smoothstep(.608,.674,position.y)
    *(1.-smoothstep(.712,.759,position.y));
  float curlDepth=lockDepth-earClearance*tuckSide;
  transformed.z-=earClearance*tuckSide+.8*max(0.,curlDepth-.019)*hoopSweep;
  transformed.y+=.014*tuckSide*smoothstep(.06,.12,lockDepth);
`}function Io(t,e,a){const s=e?.62:0,r=.513,f=new de([[-123,675,22],[-119,638,55],[-114,608,70],[-117,578,88],[-118,536,116],[-110,495,144],[-106,450,176],[-106,411,193]].map(([U,_,T])=>new Y(U*.001,_*.001,T*.001-s))),p=t.geometry.getAttribute("position"),d=t.geometry.getAttribute("skinIndex"),i=t.geometry.getAttribute("skinWeight"),l=f.getPoints(72),n=new Uint32Array(l.length),o=new Float64Array(l.length).fill(1/0);for(let U=0;U<p.count;U++){const _=p.getX(U),T=p.getY(U),j=p.getZ(U);if(!(_<-.18||_>-.05||T<.39||T>.701||j+s<-.04||j+s>.25))for(let E=0;E<l.length;E++){const q=l[E],I=T-q.y;if(Math.abs(I)>.025)continue;const W=I*I+(_-q.x)**2+(j-q.z)**2;W<o[E]&&(o[E]=W,n[E]=U)}}const x=l.reduce((U,_,T)=>Math.abs(_.y-r)<Math.abs(l[U].y-r)?T:U,0),b=n[x],h=window.matchMedia("(pointer: coarse)").matches,m=h?18:36,g=[];for(let U=0;U<3;U++){const _=[],T=l.map((H,O)=>{const oe=O/72*14+U*2*Math.PI/3+.23*Math.sin(O*.18)+.055*Math.sin(O*.39+U),ee=F.smoothstep(Math.min(O,(72-O)*.72),0,12)*(.46+.54*F.smoothstep(Math.abs(H.y-r),.004,.029));return _.push(.001+.0149*ee*(1+.11*Math.cos(2*oe+.4)+.035*Math.sin(O*.27+U))),H.clone().add(new Y(.0175*ee*Math.sin(oe),.0012*ee*Math.sin(oe+U),.013*ee*Math.sin(2*oe)+.003*ee-.017*(1-ee)))}),j=new de(T),E=new Ue(j,72,1,m,!1),q=[],I=E.getAttribute("position"),W=[],Z=[];for(let H=0;H<=72;H++){const O=j.getUtoTmapping(H/72,0)*72,oe=Math.min(72,Math.round(O)),ee=Math.abs(l[oe].y-r)<.012?b:n[oe],se=Math.floor(O),$=Math.min(72,se+1),te=F.lerp(_[se],_[$],O-se),ne=j.getPointAt(H/72),he=F.smoothstep(Math.abs(ne.y-r),.013,.031)*F.smoothstep(ne.y,.456,.478);for(let K=0;K<=m;K++){const ce=H*(m+1)+K,me=K*2*Math.PI/m,le=me+.08*Math.sin(3*me+U)+.045*Math.sin(H*.21+U+me),ke=.62*Math.cos(le*(h?4:7)+U)+.38*Math.sin(le*(h?7:12)-U),N=1+he*(.29*ke+.14*Math.sin(le*9+H*.11));q.push(N,N,N);const Le=new Y().fromBufferAttribute(I,ce).sub(ne).multiplyScalar(te*(1+he*(.066*ke+.023*Math.cos(le*4)))).add(ne);I.setXYZ(ce,Le.x,Le.y,Le.z);for(let Re=0;Re<4;Re++)W.push(d.getComponent(ee,Re)),Z.push(i.getComponent(ee,Re))}}E.setAttribute("skinIndex",new ue(W,4)),E.setAttribute("skinWeight",new G(Z,4)),E.setAttribute("color",new G(q,3)),g.push(E)}const c=xe(g);for(const U of g)U.dispose();const u=new Q({color:3675661,roughness:.78,vertexColors:!0});u.onBeforeCompile=U=>{U.vertexShader=`varying vec2 plaitUv;
`+U.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
plaitUv=uv;`),U.fragmentShader=`varying vec2 plaitUv;
`+U.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      // 发丝沿截面错开，粗束和细丝分别滤波，防止缩小时出现栅栏纹。
      float a=plaitUv.y*6.283185;
      float u=a+.095*sin(a*3.+plaitUv.x*8.)+.028*sin(a*9.-plaitUv.x*17.);
      float freq=fwidth(u);
      float groups=sin(u*13.+.41*sin(u*23.))*(1.-smoothstep(.20,.45,freq));
      float fibers=cos(u*28.+.8*sin(u*13.))*(1.-smoothstep(.09,.19,freq));
      float thread=sin(u*97.)*(1.-smoothstep(.01,.032,freq));
      // 原画的辫股为深栗色，减少灰绿底色并加强顺发流的细丝。
      diffuseColor.rgb*=vec3(.74,.35,.23)*(.70+.10*groups+.26*fibers+.18*thread);
    `).replace("#include <opaque_fragment>",`
      // 从屏幕空间的纹理导数恢复蒙皮后的发流切线，让窄高光随转头滑过发束。
      vec3 strand=dFdx(vViewPosition)*dFdy(plaitUv.y)-dFdy(vViewPosition)*dFdx(plaitUv.y);
      strand*=inversesqrt(max(dot(strand,strand),1.e-18));
      vec3 ray=normalize(vViewPosition);
      vec3 halfLight=normalize(ray+normalize(vec3(-.48,.86,.48)));
      float tilt=dot(strand,halfLight);
      float sheen=exp(-26.*tilt*tilt)*max(0.,dot(normal,ray));
      // 发丝沿切线产生宽窄两层反光，暗部保留束间遮蔽，避免灯光把交界冲成一片。
      float ribbon=exp(-9.*(tilt+.22)*(tilt+.22))*max(0.,dot(normal,ray));
      outgoingLight*=.42+.39*vColor.r;
      outgoingLight+=vec3(.112,.032,.009)*(sheen+.39*ribbon)*(.55+.19*groups+.28*fibers+.13*thread)*vColor.r;
      #include <opaque_fragment>
    `)};const v=new ge(c,u);v.name="RoguePlait",v.bindMode=t.bindMode,v.bind(t.skeleton,t.bindMatrix),v.frustumCulled=!1;const k=new bt([[19,-12],[23,-11],[23,-9],[21,-8],[21,8],[23,9],[23,11],[19,12],[19,-12]].map(([U,_])=>new fe(U*.001,_*.001)),24),w=l[x];k.scale(.95,1,.95).rotateX(-.44).translate(w.x,r,w.z+.003);const y=[],C=[];for(let U=0;U<k.getAttribute("position").count;U++)for(let _=0;_<4;_++)y.push(d.getComponent(b,_)),C.push(i.getComponent(b,_));k.setAttribute("skinIndex",new ue(y,4)),k.setAttribute("skinWeight",new G(C,4));const M=new Q({color:10971949,metalness:.72,roughness:.43}),z=new ge(k,M);z.bindMode=t.bindMode,z.bind(t.skeleton,t.bindMatrix),z.frustumCulled=!1;const L=new bt([[19,-19],[24,-18],[27,-15],[27,-11],[25,-8],[28,-6],[28,-2],[26,1],[28,4],[28,8],[25,11],[22,12],[19,10],[19,-19]].map(([U,_])=>new fe(U*.001,_*.001)),32);L.rotateX(-.31).translate(-.106,.438,.184-s);const B=n[67],P=[],S=[];for(let U=0;U<L.getAttribute("position").count;U++)for(let _=0;_<4;_++)P.push(d.getComponent(B,_)),S.push(i.getComponent(B,_));L.setAttribute("skinIndex",new ue(P,4)),L.setAttribute("skinWeight",new G(S,4));const X=new Q({color:6429715,roughness:.51}),A=new ge(L,X);A.bindMode=t.bindMode,A.bind(t.skeleton,t.bindMatrix),A.frustumCulled=!1;const R=new Q({color:8789785,roughness:.88,side:be}),V=[.123,.097].map((U,_)=>{const T=new We(1,1,7,16),j=T.getAttribute("position"),E=[],q=[];for(let W=0;W<j.count;W++){const Z=j.getX(W),H=.5-j.getY(W),O=-.095+_*.008+.05*H-.014*H*H+Z*(.01+.023*H),oe=.438-U*H+Z*.031*H**4,ee=.207-s+_*.005+.011*Math.sin(H*3.8)+.01*Math.sin(Z*9+H*3)*H;j.setXYZ(W,O,oe,ee);for(let se=0;se<4;se++)E.push(d.getComponent(B,se)),q.push(i.getComponent(B,se))}T.setAttribute("skinIndex",new ue(E,4)),T.setAttribute("skinWeight",new G(q,4)),T.computeVertexNormals();const I=new ge(T,R);return I.bindMode=t.bindMode,I.bind(t.skeleton,t.bindMatrix),I.frustumCulled=!1,I}),D=new fe;ot.set(a,D);for(const[U,_]of[[u,0],[M,1],[X,2],[R,2]]){const T=U.onBeforeCompile.bind(U);U.customProgramCacheKey=()=>"rogue-plait-motion-"+_,U.onBeforeCompile=(j,E)=>{T(j,E),j.uniforms.plaitOffset={value:D},j.vertexShader=`uniform vec2 plaitOffset;
`+j.vertexShader.replace("#include <skinning_vertex>",`
        float plaitTravel=${_===1?"plaitOffset.x":_===2?"plaitOffset.y":"mix(plaitOffset.y,plaitOffset.x,smoothstep(.453,.499,position.y))*(1.-smoothstep(.546,.659,position.y))"};
        transformed.x+=plaitTravel;
        transformed.z+=.23*plaitTravel;
        #include <skinning_vertex>
      `)}}return v.add(z,A,...V),t.add(v),()=>{ot.get(a)===D&&ot.delete(a),v.removeFromParent(),L.dispose(),X.dispose(),V.forEach(U=>U.geometry.dispose()),R.dispose(),k.dispose(),M.dispose(),c.dispose(),u.dispose()}}function He(t,e,a=!1){const{position:s,normal:r}=t.attributes;if(!s||!r)return;const f=new Y,p=new Y,d=new Map;for(let i=0;i<s.count;i++){const l=s.getX(i),n=s.getY(i),o=s.getZ(i),x=e(l,n,o);if(x<=0)continue;const b=l+","+n+","+o;let h=d.get(b);h||(h={sum:new Y,vertices:[],fade:x},d.set(b,h)),h.sum.add(p.fromBufferAttribute(r,i)),h.vertices.push(i)}for(const{sum:i,vertices:l,fade:n}of d.values())if(!(l.length<2||i.lengthSq()<.16*l.length*l.length)){i.normalize();for(const o of l){f.fromBufferAttribute(r,o);const x=f.dot(i);if(x<0)continue;const b=a?n*F.smoothstep(x,.68,.93):n;f.lerp(i,b).normalize(),r.setXYZ(o,f.x,f.y,f.z)}}}const jt=`
  vec4 ridingTrim(vec2 uv,vec3 hide){
    float along=uv.x;
    float across=uv.y+.008-.18*along;
    float aa=clamp(max(fwidth(across),fwidth(along)),.00025,.009);
    float fade=1.-smoothstep(.003,.009,aa);
    // 斜带从纵向压条下穿过，压暗两侧切边，保留皮革自身颗粒。
    float wrap=abs(along-.031+.43*across);
    float strap=abs(across);
    float edge=1.-smoothstep(.006,.006+aa,wrap);
    vec3 color=hide*(1.-.6*(1.-smoothstep(.007,.012,wrap)));
    color=mix(color,hide*1.48,edge);
    color*=.47+.53*smoothstep(.009,.015,strap);
    float panel=1.-smoothstep(.008,.008+aa,strap);
    color=mix(color,hide*1.27,panel);
    color+=vec3(.092,.036,.011)*fade*(1.-smoothstep(.00035,.00085+aa,abs(strap-.007)));
    // 三枚圆头钉分别落在护腕头、中、尾，近景保留暗座、铜边与偏心高光。
    float row=clamp(floor((along-.011)/.023+.5),0.,2.);
    vec2 p=vec2(across,along-.011-row*.023);
    float r=length(p);
    float cap=1.-smoothstep(.0035,.0035+aa,r);
    color*=.32+.68*smoothstep(.004,.006+aa,r);
    vec3 gold=vec3(.53,.229,.046)*(.61+.45*smoothstep(.001,.0036,r));
    gold+=vec3(.72,.5,.21)*fade*(1.-smoothstep(.0003,.0019+aa,length(p-vec2(-.001,.0013))));
    float area=smoothstep(.001,.006,along)*(1.-smoothstep(.062,.07,along));
    return vec4(mix(hide,mix(color,gold,cap),area),cap*area);
  }
`;function an(t,e){const a={value:0},s=[];return t.traverse(r=>{if(!(r instanceof J)||!(r.material instanceof Q))return;const f=r.material,p=f.name===(e?"Mage aged hand":"Rogue skin and nails"),d=f.name===(e?"mage-reference-surface":"rogue-reference-surface");if(!p&&!d)return;const i=f.clone();i.customProgramCacheKey=()=>"grip-surface-"+f.name,i.onBeforeCompile=l=>{l.uniforms.gripRelease=a,l.vertexShader=`varying vec3 handRest;
`+l.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
handRest=position;`);const n=p?`
     vec3 finger=handRest-vec3(-.016,.019,.132);
     float along=dot(finger.xz,vec2(.682,-.731));
     float across=dot(finger.xz,vec2(.731,.682));
     float thumb=(1.-smoothstep(.017,.028,abs(across)))*smoothstep(-.004,.014,handRest.y);
     float nail=(1.-smoothstep(.82,1.,length(vec2((along-.031)/.019,across/.012))))*thumb;
     float fold=along+.004*cos(across*97.);
     float joint=exp(-pow(abs(fold)/.0022,2.))+.48*exp(-pow(abs(fold+.006)/.0016,2.));
     float detail=1.-smoothstep(.001,.006,fwidth(along));
     float pore=fract(sin(dot(floor(handRest*790.),vec3(17.2,38.7,59.1)))*4738.);
     diffuseColor.rgb*=1.+(pore-.5)*detail*.085;
     diffuseColor.rgb*=1.-joint*thumb*detail*${e?".28":".17"};
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.07,1.17,1.21),nail*(1.-.48*gripRelease));
     // 皮肤色差锁在绑定空间，远处淡出细纹，避免移动中闪烁。
     float palm=1.-smoothstep(.19,.227,handRest.z);
     float flush=thumb*exp(-abs(along-.014)*52.)*(.58+.42*gripRelease);
     float mottling=sin(handRest.x*181.+sin(handRest.z*236.))*sin(handRest.z*173.);
     diffuseColor.rgb*=mix(vec3(1.),${e?"vec3(.93,1.015,1.07)":"vec3(1.14,1.045,.98)"},palm);
     diffuseColor.rgb*=1.+palm*detail*mottling*${e?".085":".025"};
     diffuseColor.rgb*=1.+flush*vec3(.11,-.065,-.045);
     ${e?`
     // 法师手背的肤色层次随原有骨骼运动，避开甲床、指腹和衣袖。
     float backSkin=smoothstep(.001,.024,handRest.y)*(1.-smoothstep(.295,.36,handRest.z))*(1.-nail);
     float wrist=handRest.z-.18;
     float tendon=handRest.x+.052+.39*wrist+.007*sin(wrist*44.);
     // 拇指根部两条浅静脉在腕部合流，分叉沿肌腱走向渐隐。
     float branch=tendon-.023*smoothstep(-.021,.059,-wrist);
     float veinDist=min(abs(tendon),abs(branch+.003*sin(wrist*65.)));
     float vein=(1.-smoothstep(.001,.007,veinDist))*smoothstep(.13,.20,handRest.z);
     vec2 spotUv=handRest.xz*68.+handRest.y*vec2(12.,-21.);
     vec2 cell=floor(spotUv);
     vec3 seed=fract(sin(vec3(dot(cell,vec2(23.,57.)),dot(cell,vec2(59.,37.)),dot(cell,vec2(31.,17.))))*1783.);
     vec2 spotDelta=fract(spotUv)-.23-.54*seed.xy;
     float ageSpot=(1.-smoothstep(.035,.13+.11*seed.z,length(spotDelta)))*smoothstep(.54,.85,seed.z);
     // 关节细褶弯向指节两侧，抬指时减弱折痕。
     float seam=fold+.0012*sin(across*318.);
     float fineWrinkle=exp(-abs(seam+.012)*720.)+.7*exp(-abs(seam-.005)*950.);
     diffuseColor.rgb*=1.-backSkin*(vein*vec3(.23,.065,.034)+ageSpot*detail*vec3(.27,.43,.49)
       +thumb*fineWrinkle*detail*(.32-.11*gripRelease));
     `:""}
     // 甲缘和甲根保留浅色弧线，放开时甲床恢复血色。
     float edge=smoothstep(.039,.048,along)+.44*(1.-smoothstep(.014,.021,along+.003*cos(across*150.)));
     diffuseColor.rgb+=nail*edge*vec3(.11,.085,.065);
     float polish=nail;
   `:`
     vec2 grainUv=vec2(handRest.x+.34*handRest.z, handRest.z-.34*handRest.x);
     float density=1.-smoothstep(.001,.006,max(fwidth(grainUv.x),fwidth(grainUv.y)));
     float rib=sin(grainUv.x*920.)*sin(grainUv.y*843.);
     diffuseColor.rgb*=1.+density*rib*.095;
     float polish=0.;
   `,o=e?"":`
     vec3 wristAxis=normalize(vec3(-.58,.36,1.));
     vec3 wristLocal=handRest-vec3(-.152,.013,.270);
     float lengthwise=dot(wristLocal,wristAxis);
     float transverse=dot(wristLocal,normalize(vec3(1.,0.,.58)));
     float aa=max(fwidth(lengthwise),.00035);
     float band=smoothstep(-.014-aa,-.014+aa,lengthwise);
     float edgeLine=1.-smoothstep(.0012,.0012+aa,abs(lengthwise+.008));
     float threadLine=1.-smoothstep(.0007,.0007+aa,abs(lengthwise+.002));
     float stitches=threadLine*step(.36,fract(transverse*110.))*(1.-smoothstep(.002,.006,fwidth(transverse)));
     float ridges=sin(transverse*713.+lengthwise*112.)*sin(lengthwise*375.);
     vec3 leather=vec3(.062,.023,.009)*(1.+.15*ridges*(1.-smoothstep(.002,.005,aa))+.12*cos(lengthwise*148.));
     leather+=vec3(.34,.159,.046)*(edgeLine+.6*stitches);
     vec4 trim=ridingTrim(vec2(lengthwise,transverse),leather);
     diffuseColor.rgb=mix(diffuseColor.rgb,trim.rgb,band);
     polish=max(polish,trim.a);
   `;l.fragmentShader=(e?"":jt)+`uniform float gripRelease; varying vec3 handRest;
`+l.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
`+n+o).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.37,polish);`)},r.material=i,s.push(()=>{r.material=f,i.dispose()})}),{release:a,dispose:()=>s.forEach(r=>r())}}function rn(t){const e=[];return t.traverse(a=>{if(!(a instanceof J)||a.material.name!=="Mage aged hand")return;const s=a.material,r=s.clone();r.customProgramCacheKey=()=>"mage-table-palm",r.onBeforeCompile=f=>{f.fragmentShader=f.fragmentShader.replace("#include <map_fragment>",`
        vec3 baseSkin=diffuseColor.rgb;
        #include <map_fragment>
        #ifdef USE_MAP
          float palm=1.-smoothstep(.155,.17,vMapUv.y);
          diffuseColor.rgb=mix(diffuseColor.rgb,baseSkin*vec3(.78,.625,.52),palm*.8);
        #endif
      `)},a.material=r,e.push(()=>{a.material=s,r.dispose()})}),()=>e.forEach(a=>a())}function ln(t,e){const a=e==="raven",s=[];return t.traverse(r=>{const f=r;if(!f.isMesh||Array.isArray(f.material))return;const p=f.material;if(p.name!==(a?"Raven slate talons":"Boar split hoof"))return;const d=p.clone();d.customProgramCacheKey=()=>p.customProgramCacheKey()+"-keratin-"+e,d.onBeforeCompile=(i,l)=>{p.onBeforeCompile(i,l),i.vertexShader=`varying vec3 digitRest;
`+i.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
digitRest=position;`);const n=a?`
        // 中趾伸出较远，左右趾依各自趾轴弯曲，鳞缘随关节收窄。
        float center=1.-smoothstep(.009,.021,abs(p.x+.033));
        float tipZ=.109-.016*center;
        float toe=1.-smoothstep(.166,.208,p.z);
        float nail=1.-smoothstep(tipZ+.004,tipZ+.016,p.z);
        // 趾腹向两侧弯折，关节处的鳞片间距更宽，甲尖保持光滑。
        float plate=(p.z+.0016*sin(171.*p.x+8.*p.z)+.12*p.y)*85.+.29*sin(79.*p.z+105.*p.x);
        float visible=1.-smoothstep(.19,.54,fwidth(plate));
        float ridge=cos(6.283*plate);
        float scales=toe*(1.-nail)*visible;
        diffuseColor.rgb*=1.+scales*(.11*ridge-.18*smoothstep(.61,.99,-ridge));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.76,.88,1.04),toe);
        float polish=.25*toe+.66*nail;
        float relief=.000092*scales*ridge;
      `:`
        // 两瓣蹄壳沿各自生长方向展开细纹，蹄缘带有轻微磨损。
        float axis=p.x+.23*(p.z-.11);
        float wall=1.-smoothstep(.133,.166,p.z+.003*sin(axis*116.));
        float grain=axis*128.+.32*sin(p.z*62.+axis*47.)+.17*sin(axis*302.);
        float visible=1.-smoothstep(.18,.52,fwidth(grain));
        float grooves=sin(6.283*grain)*visible;
        float wear=1.-smoothstep(.096,.119,p.z+.006*sin(axis*87.));
        float growth=sin(p.z*410.+3.*sin(axis*84.));
        diffuseColor.rgb*=1.+wall*(.091*grooves+.035*growth);
        diffuseColor.rgb+=wall*vec3(.033,.018,.009)*(.23+.77*wear);
        float polish=wall*(.34+.29*wear+.04*grooves);
        float relief=wall*(.000045*grooves+.000038*growth);
      `;i.fragmentShader=`varying vec3 digitRest;
`+i.fragmentShader.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
          vec3 p=digitRest;
          ${n}
          roughnessFactor=mix(roughnessFactor,.31,polish);`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
          // 用实际屏幕足迹计算微表面坡度，关节转动时反光随表面一起变化。
          vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
          vec3 tx=cross(dy,normal),ty=cross(normal,dx);
          float area=dot(dx,tx);
          vec3 slope=(dFdx(relief)*tx+dFdy(relief)*ty)*sign(area)/max(abs(area),1e-8);
          normal=normalize(normal-slope/(1.+length(slope)));`)},f.material=d,s.push(()=>{f.material===d&&(f.material=p),d.dispose()})}),()=>s.forEach(r=>r())}const Go=[[.015,.329,-.452],[.015,.28,-.455],[.015,.235,-.461],[.015,.19,-.466],[.015,.137,-.465]],Zo=[[.015,.385,.179],[.015,.344,.181],[.015,.306,.181],[.015,.243,.172],[.015,.208,.176]];function gt(t){return`
    float waistY=position.y-${t?"0.071":"0.146"};
    float waistWidth=1.-smoothstep(.168,.262,abs(position.x));
    float waistLift=smoothstep(-.225,-.071,waistY)*(1.-smoothstep(.062,.265,waistY));
    transformed.y+=${t?"0.026":"0.044"}*waistLift*waistWidth;
  `}function Wo(t,e){const a=[],s=new Y(t?-.033:-.036,t?.071:.146,t?-.457:.192),r=new ut().makeRotationFromEuler(new vo(t?.15:.065,t?-.19:.035,.188,"YXZ"));r.setPosition(s);function f(w,y,C){e.push(new Ue(w,C,y,8,!1).applyMatrix4(r));for(const M of[0,1]){const z=w.getPoint(M);e.push(new re(y,8,6).translate(z.x,z.y,z.z).applyMatrix4(r))}}const p=new de([[.033,.035],[.016,.035],[-.028,.035],[-.037,.032],[-.039,.024],[-.039,-.024],[-.037,-.032],[-.028,-.035],[.016,-.035],[.033,-.035]].map(([w,y])=>new Y(w,y,.004)));f(p,.0046,40),f(new xo(new Y(-.043,0,.006),new Y(-.032,0,.012),new Y(-.015,0,.001)),.0028,10);const d=[-.014,.01,.032],i=new Pt;i.moveTo(-.046,-.025),i.quadraticCurveTo(-.046,-.031,-.04,-.031),i.lineTo(.063,-.031),i.lineTo(.063,.031),i.lineTo(-.04,.031),i.quadraticCurveTo(-.046,.031,-.046,.025),i.closePath();for(const w of d){const y=new bo;y.absarc(w,0,.0025,0,Math.PI*2,!0),i.holes.push(y)}const l=new Ut(i,{depth:.013,curveSegments:6,bevelSegments:2,bevelThickness:.001,bevelSize:6e-4}),n=l.attributes.uv,o=l.attributes.position;for(let w=0;w<o.count;w++)n.setXY(w,(o.getX(w)+.046)/.109,(o.getY(w)+.031)/.062);l.setIndex(Array.from({length:o.count},(w,y)=>y)),a.push(l.translate(0,0,-.014).applyMatrix4(r));const x=new Ae(.173,.06,.022,24,2,1),b=x.attributes.position;for(let w=0;w<b.count;w++){const y=b.getX(w)-.032,C=b.getY(w),M=F.smoothstep(-y,.079,.118),z=t?.035:.046;b.setXYZ(w,y,C,b.getZ(w)-.017-M*z)}x.computeVertexNormals(),a.push(x.applyMatrix4(r)),a.push(new Ae(.014,.077,.023).translate(.052,0,-.005).applyMatrix4(r));for(const w of d)e.push(new pe(.0031,65e-5,5,12).translate(w,0,7e-4).applyMatrix4(r));const h=new Y(t?-.087:-.105,t?.025:.091,t?-.466:.187),m=t?.016:.019;e.push(new pe(m,.0024,7,24).translate(0,-m,0).rotateY(t?-.29:-.09).rotateX(t?.17:-.52).translate(h.x,h.y+m,h.z+.003)),e.push(new re(.0085,12,8).scale(1,1,.59).translate(h.x,h.y+m,h.z+.004)),a.push(new Ae(.019,.036,.025).rotateX(-.12).translate(h.x,h.y+m+.012,h.z-.01));const g=new Ae(.326,.059,.025,32,4,1),c=g.attributes.position;for(let w=0;w<c.count;w++){const y=c.getX(w),C=c.getY(w),M=y/.163,z=t?.154-.045*M*M-.051*M**4:.138+.009*M-.032*M*M-.048*M**4;c.setXYZ(w,y,.087+C+.026*M*M,(t?-.62:0)-z+.0125+c.getZ(w)+.18*C)}g.computeVertexNormals(),a.push(g);const u=xe(a);for(const w of a)w.dispose();const v=new Q({color:4727573,roughness:.82});v.onBeforeCompile=w=>{w.vertexShader=`varying vec2 beltUv; varying vec3 beltPoint;
`+w.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
beltUv=uv;beltPoint=position;`),w.fragmentShader=`varying vec2 beltUv; varying vec3 beltPoint;
`+w.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float grain=fract(sin(dot(floor(beltPoint*875.),vec3(12.9898,78.233,37.719)))*43758.54);
      float edge=min(beltUv.y,1.-beltUv.y);
      float repeatU=beltUv.x*(beltPoint.z<${t?"-0.62":"0."}?34.:13.);
      float fade=1.-smoothstep(.24,.63,fwidth(repeatU));
      float stitch=(1.-smoothstep(.017,.036,abs(edge-.092)))*fade*(1.-smoothstep(.21,.35,abs(fract(repeatU)-.5)));
      float scuff=sin(119.*beltPoint.x+39.*beltPoint.y+1.7*sin(115.*beltPoint.y));
      float crease=1.-smoothstep(.007,.038,abs(edge-.155));
      diffuseColor.rgb*=.44+.56*smoothstep(.0,.19,edge)+.32*(grain-.5)*fade+.09*scuff-.21*crease;
      diffuseColor.rgb+=vec3(.056,.026,.011)*stitch;
    `)};const k=new J(u,v);return k.name="RogueLeatherBelt",k}function cn(t,e){const a=t.getObjectByName("root");let s;t.traverse(c=>{const u=c;u.isSkinnedMesh&&!Array.isArray(u.material)&&u.material.name==="rogue-reference-surface"&&(s=u)});const r=a&&s?s.skeleton.bones.indexOf(a):-1;if(!s||!a||r<0)return;const f=[],p=e?Go:Zo;for(const[c,u,v]of p)f.push(new re(.0105,14,8).scale(1,1,.55).translate(c,u,v+.002)),f.push(new pe(.011,.00165,5,20).translate(c,u,v+.005));const[d,i,l]=p[3],n=e?new Y(.127,.18,-.412):new Y(.129,.219,.15),o=new go(new Y(d,i,l+.009),new Y(.037,i-.103,e?-.437:.195),new Y(.116,n.y-.077,e?-.396:.177),n);f.push(new re(.007,10,6).translate(n.x,n.y,n.z));const x=Math.round(o.getLength()/.007);for(let c=0;c<=x;c++){const u=o.getPointAt(c/x),v=o.getTangentAt(c/x),k=new Ie().setFromUnitVectors(new Y(1,0,0),v);f.push(new pe(.0038,.0012,4,10).scale(1.38,.88,1).rotateX(c%2?.95:-.3).applyQuaternion(k).translate(u.x,u.y,u.z))}const b=Wo(e,f),h=xe(f);for(const c of f)c.dispose();const m=new Q({color:13142333,metalness:.68,roughness:.37});for(const c of[m,b.material])c.customProgramCacheKey=()=>`rogue-waist-${e}`,c.onBeforeCompile=u=>{u.vertexShader=u.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
`+gt(e))};const g=new J(h,m);return g.name="RogueWaistcoatBrass",g.matrixAutoUpdate=!1,g.matrix.multiplyMatrices(s.skeleton.boneInverses[r],s.bindMatrix),g.add(b),a.add(g),()=>{g.removeFromParent(),b.geometry.dispose(),b.material.dispose(),h.dispose(),m.dispose()}}function Ho(t,e){const a=t.skeleton,s=a.bones.findIndex(m=>m.name===(e?"RogueWaist":"root")),r=a.bones.map((m,g)=>({i:g,name:m.name,x:a.boneInverses[g].clone().invert().elements[12]})).filter(m=>m.name==="arm_L"||m.name==="arm_R").sort((m,g)=>m.x-g.x);if(s<0||r.length!==2)return()=>{};const f=m=>.3*F.smoothstep(Math.abs(m),.156,.303),p=t.geometry,d=p.getAttribute("position"),i=p.getAttribute("skinIndex"),l=p.getAttribute("skinWeight").clone();for(let m=0;m<d.count;m++){const g=d.getX(m),c=d.getY(m);if(c<.326||Math.abs(g)<.145)continue;const u=r[g>0?1:0].i,v=i.getX(m),k=i.getY(m);if(!(v===s&&k===u||v===u&&k===s))continue;const w=l.getX(m)+l.getY(m),y=F.smoothstep(c,.326,.448),C=f(g),M=F.lerp(l.getX(m),w*(v===u?C:1-C),y);l.setXY(m,M,w-M)}const n=new ie;n.index=p.index,n.attributes={...p.attributes,skinWeight:l},n.morphAttributes=p.morphAttributes,n.morphTargetsRelative=p.morphTargetsRelative,n.groups=p.groups,n.drawRange=p.drawRange,t.geometry=n;const o=[];for(const m of[-1,1]){const g=(M,z,L=0)=>{const B=.13+z*2.91,P=e?.023*M+.035*M**4:.018*M+.036*M**3,S=e?0:M*M,X=M*M*F.smoothstep(z,.45,.94);return new Y(m*(.142+(e?.132:.121)*M+.009*Math.sin(B)-.019*X),.465-P+.022*X*(e?1:0)+(.117+L-.012*S)*Math.sin(B)+.016*(1-z)**8,(e?-.637:.001)+(.146+L-.017*M-.028*S-(e?.015:.024)*X-(m<0?.03:.006)*(1-M)**3)*Math.cos(B))},c=(M,z)=>{const L=M.getAttribute("position"),B=new ve(z),P=[],S=[],X=[];for(let A=0;A<L.count;A++){const R=f(L.getX(A));P.push(s,r[m===1?1:0].i,0,0),S.push(1-R,R,0,0),X.push(B.r,B.g,B.b)}M.setAttribute("skinIndex",new ue(P,4)),M.setAttribute("skinWeight",new G(S,4)),M.setAttribute("color",new G(X,3)),o.push(M)},u=new We(1,1,18,32),v=u.getAttribute("position");for(let M=0;M<v.count;M++){const z=g(M%19/18,Math.floor(M/19)/32);v.setXYZ(M,z.x,z.y,z.z)}u.computeVertexNormals(),c(u,3676431);const k=new We(1,1,18,6),w=k.getAttribute("position");for(let M=0;M<w.count;M++){const z=M%19/18,L=Math.floor(M/19)/6,B=g(z,0);w.setXYZ(M,B.x-m*.006*L*z,B.y-.009*L,B.z-.001-.012*L*L)}k.computeVertexNormals(),c(k,5515541);const y=new We(1,1,10,32),C=y.getAttribute("position");for(let M=0;M<C.count;M++){const z=M%11/10,L=Math.floor(M/11)/32,B=g(1,L),P=Math.sin(Math.PI*L),S=Math.sin(.5*Math.PI*z),X=e?-.637:.001,A=e?.224:.208,R=F.lerp(B.x,m*A,z*z)-m*.006*S,V=F.lerp(B.y,.443-.052*P,S),D=F.lerp(B.z,X+(B.z-X)*.42,z);C.setXYZ(M,R,V,D)}y.computeVertexNormals(),c(y,5319707);for(const M of[0,.67,.97,1]){const z=Array.from({length:21},(L,B)=>g(M,B/20,.001));c(new Ue(new de(z),32,M===1?.004:.002,6),M===.97?9920570:3414031)}for(const M of[0,.018,1]){const z=Array.from({length:15},(L,B)=>g(B/14,M,.001));c(new Ue(new de(z),18,M===.018?.001:.003,6),M===.018?11893056:3611154)}for(const M of[.24,.52,.82]){const z=g(M,.067,.001);c(new re(.0061,12,8).scale(1,1,.62).translate(...z.toArray()),13666872)}}const x=xe(o);o.forEach(m=>m.dispose());const b=new Q({vertexColors:!0,side:be,roughness:.77});b.onBeforeCompile=m=>{m.vertexShader=`varying vec3 leatherP;
`+m.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
leatherP=position;`),m.fragmentShader=`
      varying vec3 leatherP;
      // 双线性插值使皮纹在镜头移动时连续。
      float hideNoise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 n=fract(sin(dot(i,vec2(23.7,79.3))+vec4(0.,23.7,79.3,103.))*4375.);
        return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
      }
    `+m.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec2 hideUV=vec2(abs(leatherP.x),leatherP.y-leatherP.z*.53);
      float grain=hideNoise(hideUV*96.)*.42+hideNoise(hideUV*318.)*.58;
      float fold=smoothstep(.155,.237,hideUV.x);
      float edge=1.-smoothstep(.0,.045,min(vUv.y,1.-vUv.y));
      if(vColor.r<.102){
        // 按原画回到深棕皮革，增强已存在的皮纹及缝边受光。
        float wearBand=edge*(.55+.45*grain);
        diffuseColor.rgb*=mix(.33,.86,fold)*(.39+grain*.91+wearBand*.39)*vec3(.91,.69,.53);
        diffuseColor.rgb+=vec3(.023,.010,.005)*wearBand;

      }
    `)},b.defines={USE_UV:""};const h=new ge(x,b);if(!e){const m=x.getAttribute("position");for(let g=0;g<m.count;g++){const c=m.getX(g),u=m.getY(g),v=F.smoothstep(Math.abs(c),.155,.32)*(1-F.smoothstep(u,.5,.62));m.setX(g,c-Math.sign(c)*.021*v)}}return h.name="RogueShoulderLeather",h.bindMode=t.bindMode,h.bind(a,t.bindMatrix),h.frustumCulled=!1,t.add(h),()=>{h.removeFromParent(),x.dispose(),b.dispose(),t.geometry=p,n.index=null,n.attributes={skinWeight:l},n.morphAttributes={},n.dispose()}}function Oo(t,e){const{position:a,skinIndex:s,skinWeight:r}=t.geometry.attributes,f=e?.62:0,p=24,d=8,i=[],l=[],n=[];for(let w=0;w<a.count;w++)Math.abs(a.getX(w))<.025&&a.getY(w)>.331&&a.getY(w)<.445&&a.getZ(w)+f>.104&&n.push(w);if(!n.length)return()=>{};for(let w=0;w<=p;w++){const y=w/p,C=.345+.078*y,M=.007+.004*Math.sin(y*Math.PI);let z=1/0,L=n[0];for(const B of n){const P=(a.getX(B)-M)**2+1.8*(a.getY(B)-C)**2;P<z&&(z=P,L=B)}i.push(L),l.push(new Y(M,C,a.getZ(L)))}const o=[],x=[],b=[],h=[],m=[],g=l.map((w,y)=>.5*w.z+.25*(l[Math.max(0,y-1)].z+l[Math.min(p,y+1)].z));function c(w){for(let y=0;y<4;y++)h.push(s.getComponent(i[w],y)),m.push(r.getComponent(i[w],y))}for(let w=0;w<=p;w++){const y=l[w],C=w/p,M=F.smoothstep(C,0,.19)*(1-F.smoothstep(C,.78,1));for(let z=0;z<=d;z++){const L=z/d*2-1,B=Math.abs(L),P=z===1||z===d-1?.64:z===0||z===d?.84:1;o.push(y.x+.009*L*M,y.y,g[w]+.006*M-.004*B**4-.002*(1-M)),x.push(.34*P,.186*P,.087*P),c(w);const S=w*(d+1)+z;w<p&&z<d&&b.push(S,S+1,S+d+1,S+1,S+d+2,S+d+1)}}for(const w of[e?7:10,17]){const y=l[w],C=o.length/3;let M=g[w];for(const L of n){const B=a.getY(L)-y.y;(a.getX(L)-y.x)**2+B*B<81e-6&&(M=Math.max(M,a.getZ(L)+.39*B))}M=Math.min(M,g[w]+.006);const z=[[.006,.001,.36],[.0065,.006,.63],[.0055,.008,1],[.004,.007,.52],[.002,.007,.4],[0,.009,.95]];for(const[L,[B,P,S]]of z.entries())for(let X=0;X<16;X++){const A=X*Math.PI/8,R=B*Math.sin(A);o.push(y.x+B*Math.cos(A),y.y+R,M+P-.39*R),x.push(.64*S,.29*S,.052*S),c(w);const V=C+L*16+X,D=C+L*16+(X+1)%16;L&&b.push(V-16,D-16,V,V,D-16,D)}}const u=new ie;u.setAttribute("position",new G(o,3)),u.setAttribute("color",new G(x,3)),u.setAttribute("skinIndex",new ue(h,4)),u.setAttribute("skinWeight",new G(m,4)),u.setIndex(b),u.computeVertexNormals();const v=new Q({vertexColors:!0,side:be,roughness:.78});v.customProgramCacheKey=()=>"rogue-shirt-"+Number(e),v.onBeforeCompile=w=>{w.vertexShader=w.vertexShader.replace("#include <skinning_vertex>",gt(e)+`
#include <skinning_vertex>`),w.fragmentShader=w.fragmentShader.replace("#include <metalnessmap_fragment>",`
      #include <metalnessmap_fragment>
      float brass=1.-smoothstep(.1,.25,vColor.b/max(.001,vColor.r));
      metalnessFactor=.54*brass;
      roughnessFactor=mix(.78,.32,brass);
    `)};const k=new ge(u,v);return k.name="RogueShirtPlacket",k.bindMode=t.bindMode,k.bind(t.skeleton,t.bindMatrix),k.frustumCulled=!1,t.add(k),()=>{k.removeFromParent(),u.dispose(),v.dispose()}}function $o(t,e,a){const s=t.attributes.position,r=t.index,f=[];for(let i=0;i<((r==null?void 0:r.count)??s.count);i+=3){const l=r?r.getX(i):i;s.getX(l)*e<.072||s.getY(l)>-.38||s.getY(l)<-.99||f.push(l,r?r.getX(i+1):i+1,r?r.getX(i+2):i+2)}const p=new Map;function d(i){const l=p.get(i);if(l)return l;const n=[];for(let o=0;o<f.length;o+=3){const x=s.getY(f[o])>i;if(!(s.getY(f[o+1])>i===x&&s.getY(f[o+2])>i===x))for(let b=0;b<3;b++){const h=f[o+b],m=f[o+(b+1)%3],g=s.getY(h),c=s.getY(m);if(g>i==c>i)continue;const u=(i-g)/(c-g);n.push(F.lerp(s.getX(h),s.getX(m),u),F.lerp(s.getZ(h),s.getZ(m),u))}}return p.set(i,n),n}return function(l,n,o){const x=a?e>0?.28:-.26:e*(.177-.12*(l+.56))-.009,b=a?-.046-.15*(l+.56):.018+.045*(l+.56),h=e*Math.sin(n),m=Math.cos(n),g=d(l);let c=1/0;for(let v=0;v<g.length;v+=4){const k=g[v]-x,w=g[v+1]-b,y=g[v+2]-x,C=g[v+3]-b,M=k*m-w*h,z=y*m-C*h;if(M>0==z>0)continue;const L=M/(M-z),B=(k+(y-k)*L)*h+(w+(C-w)*L)*m;B>.012&&B<c&&(c=B)}const u=(Number.isFinite(c)?c:.055)+o;return new Y(x+u*h,l,b+u*m)}}function No(t,e){const a=[],s=new Q({vertexColors:!0,roughness:.64,metalness:.15,side:be});for(const r of[-1,1]){let f=function(m,g){const c=new ve(g),u=new G(new Float32Array(m.attributes.position.count*3),3);for(let v=0;v<u.count;v++)u.setXYZ(v,c.r,c.g,c.b);m.setAttribute("color",u),m.deleteAttribute("uv"),n.push(m)},p=function(m,g,c,u=!1){f(new Ue(new de(m,u),m.length*2,g,5,u),c)},d=function(m,g){const c=-.79-m*.022,u=e?.02:.016,v=l(c,0,0).z-(e?-.046-.15*(c+.56):.018+.045*(c+.56));return l(c,g*Math.atan2(u,v),.003)};const i=t.skeleton.getBoneByName(e?"root":r>0?"leg_L":"leg_R");if(!i)continue;const l=$o(t.geometry,r,e),n=[],o=36;if(e&&r<0){const m=[[-.218,-.303,-.098,.084,.068],[-.266,-.302,-.111,.087,.062],[-.306,-.301,-.106,.091,.076],[-.341,-.299,-.099,.09,.087],[-.375,-.297,-.087,.085,.084],[-.412,-.292,-.079,.081,.076],[-.451,-.288,-.073,.079,.075],[-.482,-.282,-.065,.066,.06],[-.506,-.279,-.061,.052,.042]],g=[],c=[];for(const[k,[w,y,C,M,z]]of m.entries())for(let L=0;L<o;L++){const B=2*Math.PI*L/o,P=.004*Math.sin(5*B+7*w)+.003*Math.sin(8*B-16*w)+.004*Math.sin(k*2.7+B*2);g.push(y+(M+P)*Math.sin(B),w+.004*Math.cos(3*B),C+(z+P)*Math.cos(B));const S=k*o+L,X=k*o+(L+1)%o;k&&c.push(S,X,S-o,X,X-o,S-o)}const u=new ie;u.setAttribute("position",new G(g,3)),u.setIndex(c),u.computeVertexNormals(),f(u,3415316);const v=u.attributes.color;for(let k=0;k<v.count;k++){const w=2*Math.PI*(k%o)/o,y=Math.floor(k/o),C=(.81+.19*Math.sin(y*2.7+w*2)+.075*Math.cos(9*w+y))*(k%o===31?.45:1);v.setXYZ(k,v.getX(k)*C,v.getY(k)*C,v.getZ(k)*C)}}for(const[m,g]of[[-.551,.025],[-.606,.057],[-.777,.025]]){const c=[],u=[];for(let k=0;k<=4;k++){const w=[];for(let y=0;y<o;y++){const C=l(m+g*(k/4-.5),2*Math.PI*y/o,k===0||k===4?.002:.004);w.push(C),c.push(...C.toArray());const M=k*o+y,z=k*o+(y+1)%o;k&&u.push(M,z,M-o,z,z-o,M-o)}(k===0||k===4)&&p(w,.0016,9656883,!0)}const v=new ie;v.setAttribute("position",new G(c,3)),v.setIndex(u),v.computeVertexNormals(),f(v,4399637)}p([[.29,-.022],[.32,-.027],[.77,-.027],[.82,-.022],[.82,.022],[.77,.027],[.32,.027],[.29,.022]].map(([m,g])=>l(-.606+g,m,.009)),.0036,13142850,!0),p([.84,.67,.49].map(m=>l(-.606,m,.012)),.0024,14261325);for(let m=0;m<5;m++){const g=-.79-m*.022;for(const c of[-1,1]){const u=d(m,c);f(new pe(.004,.0013,5,10).rotateY(c*r*.34).translate(u.x,u.y,u.z),11959353),m&&p([u,l(g+.011,0,c===1?.007:.003),d(m-1,-c)],.0022,8472099)}}const b=xe(n);for(const m of n)m.dispose();const h=new J(b,s);h.name=r>0?"RogueBootLeft":"RogueBootRight",h.matrixAutoUpdate=!1,h.matrix.multiplyMatrices(t.skeleton.boneInverses[t.skeleton.bones.indexOf(i)],t.bindMatrix),i.add(h),a.push(h)}return()=>{for(const r of a)r.removeFromParent(),r.geometry.dispose();s.dispose()}}function Ko(t,e){const a=t.getAttribute("position"),s=t.getAttribute("normal"),r=F.smoothstep,f=new Map;for(let o=0;o<a.count;o++){const x=a.getX(o),b=a.getY(o),h=a.getZ(o)+(e?.62:0);if(Math.abs(x-.001)>.031||b<.72||b>.785||h<.16)continue;const m=x+","+b+","+h;let g=f.get(m);g||(g={p:new Y(x,b,h),n:new Y,indices:[]},f.set(m,g)),g.n.add(new Y().fromBufferAttribute(s,o)),g.indices.push(o)}const p=[...f.values()];if(!p.length)return;const d=a.clone(),i=new Y,l=new Y;p.sort((o,x)=>o.p.y-x.p.y);let n=0;for(const{n:o}of p)o.normalize();for(const{p:o,n:x,indices:b}of p){const h=Math.abs(o.x-.001),m=r(o.z,.169,.192)*r(o.y,.728,.739)*(1-r(o.y,.751,.774))*(1-r(h,.015,.026));if(!m)continue;i.setScalar(0),l.setScalar(0);let g=0;for(;p[n].p.y<o.y-.012;)n++;for(let u=n;u<p.length;u++){const v=p[u];if(v.p.y>o.y+.012)break;const k=o.distanceToSquared(v.p);if(k>144e-6)continue;const w=Math.exp(-k/43e-6)*r(x.dot(v.n),-.15,.65);i.addScaledVector(v.p,w),l.addScaledVector(v.n,w),g+=w}if(g<1.01)continue;const c=F.clamp(i.multiplyScalar(1/g).sub(o).dot(x),-.002,.002)*m;l.normalize().lerp(x,1-.88*m).normalize();for(const u of b)d.setXYZ(u,o.x+x.x*c,o.y+x.y*c,a.getZ(u)+x.z*c),s.setXYZ(u,l.x,l.y,l.z)}t.setAttribute("position",d)}function Qo(t,e){const a=t.geometry,s=a.index,r=a.getAttribute("position");if(!s||!r)return;const f=new Uint8Array(r.count);for(let m=0;m<r.count;m++){const g=r.getX(m),c=r.getY(m),u=r.getZ(m)+(e?.62:0);g>-.0801&&g<-.0653&&c>.728&&c<.7471&&u>.1428&&u<.1469&&(f[m]=1),!(c<.664||c>.719||g<.093||g>.136||u<.045||u>.104)&&g>.093+.018*F.clamp((u-.063)/.017,0,1)&&c<.704+.015*F.clamp((u-.065)/.017,0,1)&&(f[m]=2)}const p=new Set,d=[],i=[],l=[];let n=!0;for(let m=0;m<s.count;m+=3){const g=f[s.getX(m)],c=f[s.getX(m+1)],u=f[s.getX(m+2)];!g&&!c&&!u||(g===1||c===1||u===1?g===1&&c===1&&u===1?d.push(m):n=!1:g&&c&&u?i.push(m):l.push(m))}if(n&&d.length===54)for(const m of d)p.add(m);const o=[];if(i.length===654&&l.length===71){for(const g of i)p.add(g);const m=[-1,-1];for(const g of l){p.add(g);const c=[s.getX(g),s.getX(g+1),s.getX(g+2)],u=c.filter(w=>!f[w]);if(u.length!==2)continue;const v=r.getZ(u[0])+(e?.62:0)>.073?1:0;m[v]===-1&&(m[v]=u[0]);const k=m[v];if(!u.includes(k))for(const w of c)o.push(f[w]?k:w)}}if(!p.size)return;const x=new ie;x.attributes={...a.attributes},x.morphAttributes=a.morphAttributes,x.morphTargetsRelative=a.morphTargetsRelative;const b=s.array.filter((m,g)=>!p.has(g-g%3)),h=new Uint32Array(b.length+o.length);return h.set(b),h.set(o,b.length),x.setIndex(new Oe(h,1)),x.userData.trimmedHoop=o.length>0,x.setAttribute("normal",a.getAttribute("normal").clone()),He(x,(m,g,c)=>{const u=c+(e?.62:0),v=Math.abs(m-.002);if(g<.63||g>.857||u<.108||v>.095)return 0;const k=F.smoothstep,w=k(u,.108,.142)*k(g,.63,.661)*(1-k(g,.832,.857))*(1-k(v,.078,.095)),y=(1-k(v,.024,.039))*(1-k(Math.abs(g-.705),.005,.014)),C=(1-k(v,.016,.024))*(1-k(Math.abs(g-.736),.003,.008));return w*(1-Math.max(y,C))},!0),Ko(x,e),t.geometry=x,()=>{t.geometry=a,x.attributes=Object.fromEntries(Object.entries(x.attributes).filter(([m,g])=>g!==a.attributes[m])),x.morphAttributes={},x.dispose()}}const St=`
  vec3 braidFrame(vec3 p){
    float y=p.y;
    float cx=-.104-.012*smoothstep(.56,.63,y)*(1.-smoothstep(.62,.65,y))
      -.014*(1.-smoothstep(.52,.60,y))+.013*(1.-smoothstep(.48,.53,y));
    // 耳环下方的首股朝颈侧弯曲，外轮廓沿肩线向下收拢。
    float crown=smoothstep(.594,.654,y);
    cx=mix(cx,-.105,crown);
    float x=(p.x-cx)/mix(.035,.043,crown);
    float front=.059+max(0.,.625-y)*.67+.009*smoothstep(.04,.085,.625-y)
      +.021*(1.-smoothstep(.452,.504,y));
    front-=.016*crown;
    float zone=smoothstep(.456,.479,y)*(1.-smoothstep(.664,.695,y))
      *(1.-smoothstep(.80,1.12,abs(x)))*smoothstep(-.031,-.012,p.z-front)
      *(1.-smoothstep(.027,.047,p.z-front));
    // 保留原画的金色束带，上下发结在束口向内收拢。
    float tie=abs(y-.536+.004*x-.007*x*x);
    zone*=smoothstep(.010,.019,tie);
    // 辫股轮流越过中线，外侧弯回发结，避开笔直的对称折痕。
    float row=(.633-y)*22.;
    float crossing=.24*sin(row*3.14159+.45);
    float across=x-crossing;
    float arc=row+.58*sqrt(across*across+.022)+.07*x*x+.105*x;
    return vec3(x,arc,zone);
  }
`,It=`
  float rogueBrocade(vec2 coord){
    vec2 tile=coord*vec2(13.,11.);
    vec2 pixel=fwidth(tile);
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 q=abs(fract(tile)-.5);
    float petal=abs(length((q-vec2(.147,.132))*vec2(1.32,.91))-.134);
    float vine=abs(q.x+.61*q.y-.346);
    return (1.-smoothstep(.012,.049,min(petal,vine)))*(1.-smoothstep(.09,.31,max(pixel.x,pixel.y)));
  }
`;function Jo(t){return`
    vec3 clothP=rogueBind-vec3(0.,0.,${t?".620":"0."});
    float span=abs(clothP.x);
    float shade=dot(diffuseColor.rgb,vec3(.26,.64,.10));
    float lining=${t?"(1.-smoothstep(-.314,-.211,clothP.z))*(1.-smoothstep(-.29,-.214,clothP.y))":"(1.-smoothstep(-.13,-.076,clothP.z))*(1.-smoothstep(-.22,-.108,clothP.y))"};
    // 后摆外侧保持橄榄色，靠内的翻卷与中缝才显出酒红里料。
    ${t?"":"lining*=1.-smoothstep(.078,.162,span)*smoothstep(.43,.88,diffuseColor.g/(diffuseColor.r+.001));"}
    float motif=rogueBrocade(clothP.xy+vec2(.59,.14)*clothP.z);
    vec3 wine=vec3(.100,.009,.007)*(.64+.62*smoothstep(.002,.115,shade));
    diffuseColor.rgb=mix(diffuseColor.rgb,wine+motif*vec3(.040,.014,.006),lining*.86);
    float shaft=${t?"smoothstep(-.231,-.151,clothP.z)*(1.-smoothstep(.377,.407,span))":"smoothstep(-.107,-.066,clothP.z)*(1.-smoothstep(.25,.282,span))"};
    shaft*=1.-smoothstep(${t?"-.420,-.285":"-.526,-.452"},clothP.y);
    float sole=1.-smoothstep(-1.0,-.95,clothP.y);
    float wrinkle=sin(127.*clothP.y+8.*sin(28.*clothP.x)+49.*clothP.z);
    vec3 wornLeather=vec3(.055,.021,.011)*(.49+.75*smoothstep(.003,.126,shade)+.108*wrinkle);
    diffuseColor.rgb=mix(diffuseColor.rgb,wornLeather*(1.-.55*sole),shaft*.91);
    roughnessFactor=mix(roughnessFactor,.61+.11*wrinkle,shaft);
    ${t?`
      // 消除坐姿后腰误烘焙的金色前襟，避免背带下方保留第二只铜扣。
      float seatBack=(1.-smoothstep(-.69,-.596,clothP.z))*(1.-smoothstep(.022,.078,clothP.y))*smoothstep(-.305,-.207,clothP.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.047,.024,.012)*(.71+.47*shade),seatBack);
    `:""}
  `}const es=`
  float backX=abs(rogueBind.x-.007);
  float behind=1.-smoothstep(-.076,-.024,rogueBind.z);
  // 背侧长发垂到肩胛，深度与衣身相差数厘米，分开两层以免金线越过发梢。
  float trail=(1.-smoothstep(-.185,-.149,rogueBind.z))*smoothstep(.229,.275,sy)*
    (1.-smoothstep(.17,.228,backX));
  float waist=.092+.13*backX;
  float width=.165+.084*smoothstep(.15,.51,sy);
  float panel=behind*(1.-trail)*smoothstep(.035,.126,sy)*(1.-smoothstep(.54,.632,sy))*
    (1.-smoothstep(width-.028,width+.016,backX));
  // 后肩育克为浅 V 形，中央缝、两道收腰省及腰封自然收至衣摆。
  float yoke=sy-.355-.48*backX;
  float dart=backX-.087-.27*abs(sy-.18);
  float seam=min(min(backX,abs(dart)),abs(yoke));
  float hem=abs(sy-waist);
  float aa=max(.0007,fwidth(sy)+fwidth(backX));
  float panelLine=1.-smoothstep(.001,.004+aa,seam);
  float piping=1.-smoothstep(.001,.003+aa,abs(abs(yoke)-.008));
  float beltEnd=1.-smoothstep(.114,.165,backX);
  float band=(1.-smoothstep(.023,.034+aa,hem))*beltEnd;
  float gold=1.-smoothstep(.0008,.0025+aa,abs(hem-.015));
  float fold=.92+.065*cos(72.*dart)+.05*sin(sy*93.+backX*32.);
  vec3 wool=mix(vec3(.063,.046,.021),vec3(.094,.062,.028),smoothstep(-.004,.004,yoke))*fold;
  // 只继承旧料的弱明暗起伏，不把正面纽扣、皮肤或大块红色带到外套上。
  float patina=smoothstep(.008,.23,dot(diffuseColor.rgb,vec3(.29,.6,.11)));
  float nap=sin(472.*sy+27.*sin(backX*11.))*sin(391.*backX+16.*sy);
  wool*=(.68+.34*patina+.11*nap*(1.-smoothstep(.002,.009,aa)))*(1.-.49*panelLine);
  wool=mix(wool,vec3(.083,.030,.012),band);
  wool+=vec3(.19,.097,.025)*(piping*.41+gold*.12*beltEnd);
  diffuseColor.rgb=mix(diffuseColor.rgb,wool,panel);
  roughnessFactor=mix(roughnessFactor,.81-.17*band,panel);
  // 后脑至颈背的卷发底层遮住旧投影内残留的肤色，发尾错开到肩线上方。
  float flow=rogueBind.x+.029*sin(21.*sy+rogueBind.x*22.)+.025*sin(10.*sy);
  float nape=smoothstep(.516+.08*sin(23.*flow),.61+.08*sin(23.*flow),sy);
  float rearHair=max(trail,nape*(1.-smoothstep(-.055,.004,rogueBind.z))*(1.-smoothstep(.148,.212,backX)));
  // 颈后内层在发束之间保持深色，避免转头露出旧的脖颈投影。
  rearHair=max(rearHair,smoothstep(.411,.557,sy)*(1.-smoothstep(-.123,-.074,rogueBind.z))*(1.-smoothstep(.115,.18,backX)));
  float yarn=flow*92.+sin(317.*flow)*.16;
  float locks=.55+.23*sin(177.*flow)+.14*sin(287.*flow+.4)
    +.12*cos(6.283*yarn)*(1.-smoothstep(.2,.6,fwidth(yarn)));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.068,.016,.007)*locks,rearHair);
  roughnessFactor=mix(roughnessFactor,.82,rearHair);
`;function ts(t){return`
    {
      float z=rogueBind.z;
      float across=sx+.34*(sy-.35);
      float outer=smoothstep(.21,.254,across)*(1.-smoothstep(.052,.145,abs(z-.012)));
      float cap=outer*smoothstep(${t?".236,.272":".212,.248"},sy)*(1.-smoothstep(.487,.56,sy));
      // 皮革亮度压缩原贴图中被横向拉长的高光，保留大块明暗与磨痕。
      float value=dot(diffuseColor.rgb,vec3(.27,.62,.11));
      float grain=sin(167.*z+sin(89.*sy))*sin(143.*sy+sin(121.*sx));
      float filterGrain=1.-smoothstep(.004,.017,length(fwidth(rogueBind)));
      vec3 hide=vec3(.097,.049,.019)*(.54+2.5*min(value,.39)+.11*grain*filterGrain);
      float hem=sy-.95*(z-.012)*(z-.012)+.17*(across-.31);
      float line=min(abs(hem-${t?".339":".391"}),abs(hem-${t?".276":".301"}));
      float aa=clamp(fwidth(hem),.0005,.015);
      float rim=1.-smoothstep(.0016,.0028+aa,line);
      hide*=1.-.37*(1.-smoothstep(.004,.012,line));
      hide+=vec3(.35,.18,.047)*rim*(.83+.17*grain)*filterGrain;
      diffuseColor.rgb=mix(diffuseColor.rgb,hide,.8*cap);
      roughnessFactor=mix(roughnessFactor,.61-.2*rim,cap);
      ${t?`
        // 浅色衬袖延续到前臂，避开身侧的外套和护腕。
        float linen=smoothstep(.247,.304,sx)*smoothstep(-.014,.102,sy)
          *(1.-smoothstep(.194,.255,sy))*smoothstep(-.172,-.095,z)*(1.-smoothstep(.205,.267,z));
        // 在肘弯处收拢几道宽褶，远处按像素足迹淡出细小的明暗变化。
        float pleat=63.*z+32.*sy+15.*sx+1.14*sin(29.*sy+11.*z);
        float trough=1.-smoothstep(.02,.47,.5+.5*sin(pleat));
        float fold=(.12*cos(pleat-.25)-.32*trough+.09*sin(47.*z-31.*sy))
          *(1.-smoothstep(.6,2.5,fwidth(pleat)));
        vec3 cloth=vec3(.51,.327,.164)*(.54+min(value,.55)+fold+.042*grain*filterGrain);
        diffuseColor.rgb=mix(diffuseColor.rgb,cloth,.66*linen);
        roughnessFactor=mix(roughnessFactor,.91,linen);`:""}
    }
  `}function os(){const a=new Uint8Array(131072),s=[[-69,753,1.35,.39],[-60,745,1.51,.37],[-52,751,1.05,.26],[-38,753,1.65,.35],[-31,759,.85,.26],[-21,761,1.12,.32],[-13,766,1.04,.34],[-6,764,1.2,.25],[5,765,.93,.32],[16,767,1.19,.28],[25,764,.87,.24],[35,754,1.45,.4],[48,758,1.1,.26],[68,742,1.23,.27],[54,748,.93,.18],[-33,740,1.22,.26],[-47,741,1.1,.24]];let r=391;function f(){return r=Math.imul(r,1664525)+1013904223>>>0,r/4294967296}for(let d=0;d<76;d++){const i=f()*135-67,l=763-.18*Math.abs(i)+(f()-.5)*18;s.push([i,l,.38+.66*f(),.065+.14*f()])}for(const[d,i,l,n]of s){const o=(d+96)*512/192,x=(i-696)*256/96,b=l*512/192,h=b*(.73+.38*f());for(let m=Math.floor(x-2*h);m<=x+2*h;m++)for(let g=Math.floor(o-2*b);g<=o+2*b;g++){if(g<0||g>=512||m<0||m>=256)continue;const c=((g-o)/b)**2+((m-x)/h)**2;a[m*512+g]=Math.max(a[m*512+g],Math.round(255*n*Math.exp(-.88*c)))}}const p=new ct(a,512,256,ft);return p.generateMipmaps=!0,p.minFilter=pt,p.magFilter=mt,p.needsUpdate=!0,p}function ss(t,e){const a=t.material,s=a.clone(),r=a.name===(e?"rogue-reference-detail":"rogue-reference-surface"),f=!window.matchMedia("(pointer: coarse)").matches,p=r&&t.geometry.userData.trimmedHoop===!0,d={value:0},i=r?os():null,l=r?new je().load(we("chars/rogue-orbit.webp"),()=>{d.value=1}):null;l&&(l.colorSpace=st,l.flipY=!1);const n={value:0},o=r?new je().load(we("chars/rogue-face-reference.webp"),()=>{n.value=1}):null;o&&(o.colorSpace=st,o.flipY=!1);const x={value:0},b=r?new je().load(we("chars/rogue-lapel-thread.webp"),()=>{x.value=1}):null;b&&(b.wrapS=et,b.wrapT=et);const h={value:0},m=r?new je().load(we("chars/rogue-vest-thread.webp"),()=>{h.value=1}):null;return m&&(m.wrapS=et,m.wrapT=et),s.customProgramCacheKey=()=>a.customProgramCacheKey()+"-rogue-v67-"+Number(p)+Number(e)+Number(r)+Number(f),s.onBeforeCompile=(g,c)=>{a.onBeforeCompile(g,c),g.vertexShader=`varying vec3 rogueBind;
`+g.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
rogueBind=position+vec3(0.,0.,`+(e?"0.620":"0.")+");"),g.vertexShader=g.vertexShader.replace("#include <skinning_vertex>",`
      ${gt(e)}
      // 两块网格保留相同绑定坐标和位移，领尖外挑，肩甲和衬领不跟着拉伸。
      float collarFlareX=abs(rogueBind.x);
      float collarFlare=smoothstep(.110,.176,collarFlareX)*(1.-smoothstep(.232,.279,collarFlareX))
        *smoothstep(.516,.558,rogueBind.y)*(1.-smoothstep(.606,.655,rogueBind.y))
        *smoothstep(-.101,-.043,rogueBind.z)*(1.-smoothstep(.104,.151,rogueBind.z));
      transformed.x+=sign(rogueBind.x)*.027*collarFlare;
      transformed.y-=.024*collarFlare;
      transformed.z+=.012*collarFlare;
      #include <skinning_vertex>
    `),e||(g.vertexShader=g.vertexShader.replace("#include <skinning_vertex>",`
        float shoulder=smoothstep(.155,.32,abs(position.x))*smoothstep(.125,.34,position.y)
          *(1.-smoothstep(.5,.62,position.y));
        transformed.x-=sign(position.x)*.021*shoulder;
        #include <skinning_vertex>
      `)),e&&!r&&(g.vertexShader=g.vertexShader.replace("#include <skinning_vertex>",`
        // 坐姿前臂已向前弯曲，肩甲只在上臂段向内收，肘腕及牌扇不动。
        float rogueSeatedShoulder=smoothstep(.192,.311,abs(position.x))*smoothstep(.205,.355,position.y)
          *(1.-smoothstep(.485,.59,position.y));
        transformed.x-=sign(position.x)*.006*rogueSeatedShoulder;
        float shin=smoothstep(-.49,-.337,position.y)*(1.-smoothstep(-.28,-.21,position.y));
        shin*=smoothstep(-.20,-.139,position.z)*smoothstep(.137,.189,abs(position.x))*(1.-smoothstep(.36,.394,abs(position.x)));
        float tuckedLeg=position.x<0.?-.292:.302;
        // 右膝由单独的裤片包围，内侧截面向膝心过渡，不能在交界处再冒出一角。
        float join=smoothstep(-.489,-.334,position.y)*(1.-smoothstep(-.265,-.184,position.y))
          *smoothstep(-.25,-.162,position.z)*smoothstep(-.404,-.368,position.x)*(1.-smoothstep(-.189,-.123,position.x));
        transformed.x=mix(transformed.x,-.297,.73*join);
        transformed.y+=.038*join;
        transformed.z=mix(transformed.z,-.123,.64*join);
        transformed.x=mix(transformed.x,tuckedLeg,.17*shin);
        transformed.z-=.026*shin;
        transformed.y+=.024*shin;
        #include <skinning_vertex>
      `)),r&&(g.vertexShader=St+g.vertexShader.replace("#include <skinning_vertex>",`
        ${qt(e)}
        // 将原发帽露在额前的尖角收回主卷内侧，遮罩避开皮肤和独立发丝网格。
        float capFront=smoothstep(.174,.200,lockDepth)*smoothstep(.856,.883,position.y)
          *(1.-smoothstep(.902,.935,position.y))*(1.-smoothstep(.040,.081,abs(position.x-.011)));
        transformed.y+=.014*capFront;
        transformed.z-=.023*capFront;
        // 左侧旧发帽在发旋下方向外鼓起，沿头骨径向收回，给耳上后梳卷发留出厚度。
        float capBlend=smoothstep(.84,.903,position.y)*(1.-smoothstep(.925,.97,position.y))
          *(1.-smoothstep(.037,.121,abs(lockDepth-.024)));
        transformed.x+=max(0.,-position.x-.101)*.62*capBlend;
        // 右耳后旧发块沿耳垂下方向颈侧收拢，为金环后弧和转头摆幅留空。
        float hoopRoom=smoothstep(.079,.106,position.x)*(1.-smoothstep(.128,.168,position.x))
          *smoothstep(.646,.681,position.y)*(1.-smoothstep(.715,.741,position.y))
          *smoothstep(.003,.058,lockDepth)*(1.-smoothstep(.106,.135,lockDepth));
        transformed.x-=.017*hoopRoom;
        transformed.z-=.014*hoopRoom;
        // 肩后残留发尖沿耳后卷束收回，保留根部和衣领的原位置。
        float endCurl=smoothstep(.183,.251,rogueBind.x)*(1.-smoothstep(.012,.042,abs(rogueBind.y-.663)))
          *(1.-smoothstep(.021,.053,abs(rogueBind.z+.117)));
        transformed+=vec3(-.076,.036,.012)*endCurl;
        // 收拢旧长发的外翻薄片，向颈背连续过渡，避开肩甲和耳前发丝。
        float trailing=(1.-smoothstep(-.149,-.093,rogueBind.z))*smoothstep(.214,.356,rogueBind.y)
          *(1.-smoothstep(.565,.684,rogueBind.y))*(1.-smoothstep(.205,.239,abs(rogueBind.x)));
        transformed.x*=1.-.41*trailing;
        transformed.z+=.058*trailing;
        transformed.y+=.068*trailing;
        vec3 braid=braidFrame(rogueBind);
        float braidArch=.5+.5*cos(6.283185*braid.y);
        transformed.z+=braid.z*(.007*braidArch-.002);
        #include <skinning_vertex>
      `)),p&&(g.vertexShader=g.vertexShader.replace("#include <skinning_vertex>",`
        vec3 ear=rogueBind;
        float rear=1.-smoothstep(.065,.074,ear.z);
        vec3 base=mix(vec3(.122,.719,.085),vec3(.106,.704,.054),rear);
        vec2 radius=mix(vec2(.011,.012),vec2(.014,.013),rear);
        float edge=length((ear.xz-base.xz)/radius);
        float tuck=(1.-smoothstep(.84,1.18,edge))*(1.-smoothstep(.002,.014,ear.y-base.y))
          *smoothstep(-.007,-.004,ear.y-base.y);
        vec3 anchor=mix(vec3(.116,.728,.083),vec3(.105,.717,.057),rear);
        transformed+=(anchor-ear)*tuck*.86;
        #include <skinning_vertex>
      `)),g.fragmentShader=It+`varying vec3 rogueBind;
`+g.fragmentShader.replace("#include <roughnessmap_fragment>",`
      #include <roughnessmap_fragment>
      float sx=abs(rogueBind.x), sy=rogueBind.y;
      float hairUndercoat=0.;
      { ${es} hairUndercoat=rearHair; }
      ${r?"":Jo(e)}
      ${a.name==="rogue-reference-surface"?ts(e):""}
      float torsoGate=smoothstep(.04,.15,sy)*(1.-smoothstep(.52,.61,sy));
      float lapelGate=torsoGate*smoothstep(.104,.159,sx)*(1.-smoothstep(.30,.336,sx));
      float redVelvet=smoothstep(.015,.087,diffuseColor.r-diffuseColor.g*1.8)*
        (1.-smoothstep(.12,.16,sx))*(1.-smoothstep(.31,.425,sy))*torsoGate;
      float goldThread=smoothstep(.042,.19,diffuseColor.g)*smoothstep(.020,.065,diffuseColor.g-diffuseColor.b);
      // 原画的翻领为哑光深织物，铜线保留局部反射。
      roughnessFactor=mix(roughnessFactor,.84-.28*goldThread,lapelGate);
      roughnessFactor=mix(roughnessFactor,.88,redVelvet);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.59,.61),redVelvet);
      ${f?`
      // 交叠斜纹服从曲面深度，远处按纹理导数平滑减弱，避免手机闪烁。
      vec2 threads=mat2(.86,.5,-.5,.86)*(rogueBind.xy+rogueBind.z*vec2(.24,.48))*175.;
      vec2 pitch=fwidth(threads);
      float visibleWeave=1.-smoothstep(.20,.47,max(pitch.x,pitch.y));
      float fibers=sin(threads.x*6.283)*sin(threads.y*6.283)*visibleWeave;
      diffuseColor.rgb*=1.+fibers*(.115*lapelGate+.095*redVelvet);
      `:""}
      ${r?`
      #ifdef USE_MAP
      // 旧皮肤色图里的颧骨斑点已被拉伸，取邻近层级的平均色，保留原有的脸颊明暗。
      vec2 cheekDelta=(rogueBind.xy-vec2(.002,.751))/vec2(.079,.023);
      float cheekFilter=(1.-smoothstep(.52,1.2,abs(cheekDelta.y)))*smoothstep(.016,.036,sx)
        *(1.-smoothstep(.079,.094,sx))*smoothstep(.115,.143,rogueBind.z);
      vec2 faceDx=dFdx(vMapUv),faceDy=dFdy(vMapUv);
      // 加宽旧痣周围的底色采样范围，避免两层色素在侧面形成重影。
      float oldMole=1.-smoothstep(.003,.010,length(rogueBind-vec3(.0765,.755,.155)));
      float blurScale=clamp((.009+.012*oldMole)/max(.00001,length(fwidth(rogueBind.xy))),1.,22.);
      if(cheekFilter>.001){
        vec3 baseTone=textureGrad(map,vMapUv,faceDx*blurScale,faceDy*blurScale).rgb*diffuse;
        diffuseColor.rgb=mix(diffuseColor.rgb,baseTone,max(.64*cheekFilter,oldMole));
      }
      // 在原贴图的眉弓带滤除旧眉细线，再由原画投影提供眉形。
      float oldBrowX=abs(rogueBind.x-.004);
      float oldBrowY=.829+.017*smoothstep(.015,.064,oldBrowX)-.012*smoothstep(.064,.083,oldBrowX);
      float oldBrowBand=(1.-smoothstep(.006,.016,abs(sy-oldBrowY)))
        *smoothstep(.008,.019,oldBrowX)*(1.-smoothstep(.069,.085,oldBrowX))*smoothstep(.127,.151,rogueBind.z);
      if(oldBrowBand>.001 && referenceReady>.5){
        float browBlur=clamp(.022/max(.0001,length(fwidth(rogueBind.xy))),1.,32.);
        vec3 cleanBrowSkin=textureGrad(map,vMapUv,faceDx*browBlur,faceDy*browBlur).rgb*diffuse;
        float oldInk=max(0.,dot(cleanBrowSkin-diffuseColor.rgb,vec3(.213,.715,.072)));
        diffuseColor.rgb=mix(diffuseColor.rgb,cleanBrowSkin,.92*oldBrowBand*smoothstep(.009,.095,oldInk));
      }
      // 原来悬空的卷发在两片 UV 上留下折线状暗影。沿脸颊弧度取同侧相邻的完整皮肤。
      vec2 cheekArc=vec2(rogueBind.z-.125,sy-.735);
      float trace=length(vec2(cheekArc.x/.024,(cheekArc.y+.24*cheekArc.x)/.016));
      float cover=(1.-smoothstep(.49,1.12,trace))*smoothstep(-.088,-.076,rogueBind.x)*(1.-smoothstep(-.055,-.046,rogueBind.x));
      // 选角与坐姿共用同一张脸图。用连续的绑定坐标推算纹理梯度，远处仍按原有层级过滤。
      vec2 clearSkin=vec2(.052+.41*cheekArc.y-.038*cheekArc.x,.271+.31*cheekArc.x+.04*cheekArc.y);
      vec2 skinDx=dFdx(clearSkin),skinDy=dFdy(clearSkin);
      if(cover>0.){
        vec3 nearby=textureGrad(map,clearSkin,skinDx,skinDy).rgb*diffuse;
        diffuseColor.rgb=mix(diffuseColor.rgb,nearby*vec3(.91,.83,.81),cover);
      }
      #endif
      // 颏底到耳下的旧色图已带深褐投影，先还原肤色，再由场景灯光塑造颌缘。
      float jawAlong=smoothstep(.012,.092,abs(rogueBind.x-.002));
      float jawLevel=.651+.045*jawAlong;
      float jawSkin=(1.-smoothstep(.011,.043,abs(sy-jawLevel)))
        *smoothstep(.067,.112,rogueBind.z)*(1.-smoothstep(.085,.098,sx))
        *(1.-smoothstep(.665,.694,sy)*(1.-smoothstep(.028,.046,sx)));
      float jawValue=dot(diffuseColor.rgb,vec3(.25,.65,.10));
      float bakedShade=1.-smoothstep(.026,.24,jawValue);
      vec3 jawBase=vec3(.46,.186,.094)*(.54+.38*smoothstep(.005,.17,jawValue));
      diffuseColor.rgb=mix(diffuseColor.rgb,jawBase,.56*bakedShade*jawSkin);
      // 耳前底图混入原发丝和硬阴影。按颧弓向耳根的深度校正底色，保留皮肤上的痣和雀斑。
      float templeDepth=rogueBind.z-.09*(sy-.74);
      float sideSkin=smoothstep(.069,.094,sx)*(1.-smoothstep(.109,.127,sx))
        *smoothstep(.677,.719,sy)*(1.-smoothstep(.771,.808,sy))
        *smoothstep(.084,.112,templeDepth)*(1.-smoothstep(.132,.156,templeDepth));
      // 下颌向内收拢时同步收窄耳前区域，覆盖旧色图在颌角的直线接缝。
      float mandible=smoothstep(.036,.074,sx)*(1.-smoothstep(.093,.112,sx))
        *smoothstep(.645,.686,sy)*(1.-smoothstep(.704,.745,sy))
        *smoothstep(.071,.101,rogueBind.z)*(1.-smoothstep(.122,.148,rogueBind.z));
      sideSkin=max(sideSkin,mandible);
      float shadowInk=1.-smoothstep(.046,.231,jawValue);
      vec3 cheekBase=vec3(.406,.161,.083)*(.84+.16*smoothstep(.0,.145,jawValue));
      diffuseColor.rgb=mix(diffuseColor.rgb,cheekBase,.90*sideSkin*shadowInk);
      // 沿下颌、锁骨和衬衫开口量取皮肤范围，深度门限把前翻的领尖剔除。
      float throatX=abs(rogueBind.x-.004);
      float throatSpan=.010+.032*smoothstep(.405,.527,sy)+.029*smoothstep(.552,.626,sy);
      float neckline=1.-smoothstep(throatSpan-.008,throatSpan+.008,throatX);
      float chestDepth=.105+.053*(1.-smoothstep(.435,.54,sy))+.055*smoothstep(.603,.663,sy);
      float neckSkin=neckline*smoothstep(.393,.437,sy)*(1.-smoothstep(.638,.679,sy))
        *smoothstep(-.006,.036,rogueBind.z)*(1.-smoothstep(chestDepth-.008,chestDepth+.009,rogueBind.z));
      // 消除旧图烘焙在脖子上的紫黑暗带和锁骨过曝，只保留适量原始起伏。
      float neckLuma=dot(diffuseColor.rgb,vec3(.27,.61,.12));
      // 内襟背面与颈侧共用一片旧投影，保留褶皱，滤掉胸前的深色孤点。
      float innerChest=smoothstep(.417,.45,sy)*(1.-smoothstep(.526,.559,sy))
        *(1.-smoothstep(.018,.044,throatX))*smoothstep(.071,.097,rogueBind.z)
        *(1.-smoothstep(.118,.145,rogueBind.z));
      float pigmentLoss=innerChest*(1.-smoothstep(.045,.177,neckLuma));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.173,.088),.87*pigmentLoss);
      // 原画的两条颈侧线从耳下向胸骨收束，锁骨向外上方延伸。
      float tendonX=throatX-.011-.51*clamp(sy-.486,0.,.163);
      float tendonSpan=smoothstep(.472,.515,sy)*(1.-smoothstep(.610,.655,sy));
      float tendon=exp(-pow(tendonX/.007,2.))*tendonSpan;
      float neckFold=exp(-pow((tendonX-.010)/.011,2.))*tendonSpan;
      float clavicleY=sy-(.466+.30*throatX-.74*throatX*throatX);
      float clavicleSpan=smoothstep(.007,.024,throatX)*(1.-smoothstep(.039,.070,throatX));
      float clavicle=exp(-pow(clavicleY/.008,2.))*clavicleSpan;
      float clavicleFold=exp(-pow((clavicleY-.011)/.013,2.))*clavicleSpan;
      float throatNotch=exp(-pow(throatX/.012,2.)-pow((sy-.476)/.019,2.));
      // 高光与骨下阴影沿同一弧线成对过渡，保持衣襟外侧原材质。
      float anatomy=.26*tendon-.16*neckFold+.24*clavicle-.15*clavicleFold-.18*throatNotch;
      vec3 neckBase=vec3(.49,.20,.104)*(.59+.58*smoothstep(.008,.48,neckLuma)+anatomy);
      diffuseColor.rgb=mix(diffuseColor.rgb,neckBase,(.52+.19*smoothstep(.51,.61,sy))*neckSkin);
      roughnessFactor=mix(roughnessFactor,.69,neckSkin);
      // 从胸前开口沿实测截面向上追到领尖，排除凹入的皮肤、外套及左侧发辫。
      float collarZ=rogueBind.z;
      float collarX=abs(rogueBind.x-.002);
      // 按门襟、胸前折面、领座和外翻领尖分别插值，胸口保留内凹深度。
      float frontRise=clamp((sy-.381)/.145,0.,1.);
      float turnOver=smoothstep(.515,.564,sy);
      float collarStand=smoothstep(.559,.611,sy);
      float collarInner=.002+.051*frontRise+.009*turnOver-.005*collarStand;
      float collarOuter=.013+.050*frontRise+.043*turnOver-.020*collarStand;
      float collarDepth=.153-.036*frontRise-.042*collarStand;
      float edgeWidth=clamp(fwidth(collarX)*.75,.00065,.003);
      float shirtBand=smoothstep(.379,.401,sy)*(1.-smoothstep(.582,.612,sy))
        *smoothstep(collarInner-.004-edgeWidth,collarInner+edgeWidth,collarX)
        *(1.-smoothstep(collarOuter-.007,collarOuter+.002,collarX))
        *smoothstep(collarDepth-.012,collarDepth+.003,collarZ);
      // 领下内折的深度低于外襟，沿原折缝向内延展，避开颈部皮肤。
      float innerFold=smoothstep(.424,.463,sy)*(1.-smoothstep(.531,.56,sy))
        *smoothstep(collarInner-.012,collarInner-.003,collarX)
        *(1.-smoothstep(.052,.065,collarX))*smoothstep(.091,.118,collarZ);
      shirtBand=max(shirtBand,innerFold)*(1.-neckSkin);
      float braidGuard=smoothstep(.062,.084,-rogueBind.x)*(1.-smoothstep(.53,.562,sy));
      shirtBand*=1.-braidGuard;
      // 外襟沿酒红马甲的内缘收窄，保留左侧发辫下方的织锦。
      float vestEdge=.014+.36*clamp(sy-.374,0.,.155)+.042*turnOver;
      shirtBand*=1.-smoothstep(vestEdge-.008,vestEdge+.002,collarX);
      // 下襟折痕紧靠马甲内缘，沿两侧折线定位原投影的暗带，避开中央锁骨。
      float dartX=rogueBind.x<0. ? .010+.65*(sy-.405) : .020+.81*(sy-.405);
      float creaseBand=(1.-smoothstep(.004,.011,abs(collarX-dartX)))
        *smoothstep(.395,.412,sy)*(1.-smoothstep(.445,.463,sy))
        *smoothstep(.106,.128,collarZ);
      shirtBand=max(shirtBand,.90*creaseBand);
      // 翻开领尖的底色与前襟共用暖亚麻，覆盖边缘旧图的青色反光。
      float collarTurn=smoothstep(.512,.557,sy)*(1.-smoothstep(.593,.628,sy))
        *smoothstep(.042,.064,collarX)*(1.-smoothstep(.091,.111,collarX))
        *smoothstep(.059,.099,collarZ)*(1.-smoothstep(.137,.169,collarZ));
      shirtBand=max(shirtBand,.79*collarTurn*(1.-neckSkin)*(1.-braidGuard));
      // 斜纹和压线跟随衬衫原网格，远处小于像素的纤维退回布料底色。
      float seamOffset=collarX-collarInner;
      float clothU=seamOffset+.20*collarZ;
      float clothV=sy-.55*collarZ;
      vec2 twill=vec2(clothU+clothV,clothU-clothV)*410.;
      vec2 shirtThread=sin(twill*6.283)*(1.-smoothstep(vec2(.15),vec2(.48),fwidth(twill)));
      // 将斜缝沿领口折面转向，压线两边保留窄亮边和凹槽。
      float foldU=seamOffset+.12*(collarZ-.135);
      float press=exp(-pow(abs(foldU-.005)*610.,2.));
      float facingFold=smoothstep(.495,.547,sy)*(1.-smoothstep(.545,.586,sy));
      float lipRoll=exp(-pow(abs(foldU-.002)*450.,2.));
      float seamLight=.78+.11*cos(foldU*176.)+.065*(shirtThread.x+shirtThread.y)-.24*press
        +.18*lipRoll-.15*facingFold*smoothstep(.012,.032,seamOffset);
      // 领口斜向缝线按实际投影尺寸淡出，防止远景出现白色虚线。
      float stitchPhase=(sy-.32*collarX)*181.;
      float stitchFade=1.-smoothstep(.16,.48,fwidth(stitchPhase));
      seamLight+=.23*press*stitchFade*smoothstep(-.35,.16,sin(6.283*stitchPhase));
      vec3 shirtLinen=vec3(.40,.259,.151)*seamLight*(1.-.14*facingFold);
      diffuseColor.rgb=mix(diffuseColor.rgb,shirtLinen,.97*shirtBand);
      roughnessFactor=mix(roughnessFactor,.83,shirtBand);
      // 从原翻领的橄榄色织物取分区，排除红马甲、衬衫、发辫与背侧衣料。
      float lapelHue=diffuseColor.g/max(.003,diffuseColor.r);
      float lapelDepth=smoothstep(.018,.052,rogueBind.z+.44*(sy-.56));
      float clothHue=smoothstep(.31,.53,lapelHue)*(1.-smoothstep(.62,.93,diffuseColor.b/max(.002,diffuseColor.g)));
      float lapelMask=(1.-shirtBand)*smoothstep(.092,.121,sx)*(1.-smoothstep(.213,.244,sx))
        *smoothstep(.168,.268,sy)*(1.-smoothstep(.584,.626,sy))*lapelDepth*clothHue;
      // 领座朝上翻折，轮廓高于前襟；沿旧织物分区把两片底布连起来。
      float standCollar=(1.-shirtBand)*smoothstep(.10,.134,sx)*(1.-smoothstep(.237,.278,sx))
        *smoothstep(.489,.55,sy)*(1.-smoothstep(.623,.671,sy))
        *smoothstep(.39,.69,lapelHue)*(1.-smoothstep(.64,.92,diffuseColor.b/max(.002,diffuseColor.g)));
      float coatCloth=max(lapelMask,.86*standCollar);
      // 沿内襟斜向编排成对卷草，收口的小叶以弧线接回主茎。
      vec2 silk=vec2(sx+.18*sy,sy-.38*sx-.32*rogueBind.z)*vec2(22.,19.5);
      float silkPixel=max(fwidth(silk.x),fwidth(silk.y));
      silk.x+=.08*sin(6.283*silk.y);
      vec2 leaf=fract(silk)-.5;
      leaf.x=abs(leaf.x);
      // 茎和内卷在圆弧右端相切，跨重复单元的顶底边界保持连续。
      vec2 bud=leaf-vec2(.206,.128);
      float angle=atan(bud.y,bud.x+.00001);
      float sweepAngle=angle<0.?angle+6.283185:angle;
      float spiral=abs(length(bud)-(.174-.021*sweepAngle));
      float vineT=smoothstep(-.39,.128,leaf.y);
      float stem=abs(leaf.x-mix(.0,.38,vineT))+.85*max(.0,leaf.y-.128);
      float crownLine=abs(leaf.x-.38*(1.-smoothstep(.128,.50,leaf.y)))+max(.128-leaf.y,.0);
      float seed=abs(length((leaf-vec2(.0,-.161))*vec2(1.5,.76))-.074);
      float tracery=min(min(spiral,seed),min(stem,crownLine));
      float embroidery=(1.-smoothstep(.007,.019+.36*silkPixel,tracery))
        *(1.-smoothstep(.06,.21,silkPixel));
      // 保留原网格衣褶的明暗，金线单独提高反射，远座逐渐退回织物底色。
      float coatValue=dot(diffuseColor.rgb,vec3(.28,.62,.10));
      // 沿肩片上下两条折边走金线，靠近衣领缺口自然收尖。
      float notch=max(0.,sx-.128);
      float upperHem=rogueBind.x<0. ? .498+.53*notch-1.7*notch*notch : .512+.77*notch-2.5*notch*notch;
      float lowerHem=.500-.37*notch-.82*notch*notch;
      float hemDistance=min(abs(sy-upperHem),abs(sy-lowerHem));
      float hemAA=clamp(.55*fwidth(hemDistance),.0004,.003);
      float edging=(1.-smoothstep(.0013,.0025+hemAA,hemDistance))*smoothstep(.127,.144,sx);
      // 原画的金线沿折边内侧留出一条更细的副线。
      float fineEdge=(1.-smoothstep(.00075,.0020+hemAA,abs(hemDistance-.0044)))*smoothstep(.127,.144,sx);
      float piping=max(max(.84*edging,.39*fineEdge),.24*smoothstep(.36,.62,coatValue));
      // 金线的位置沿绑定位曲面连续分布，镜像平铺避免柄部接缝跳变。
      vec2 embroideredUv=vec2(sx+.18*sy,sy-.38*sx-.32*rogueBind.z)*vec2(18.,14.);
      float sourcedThread=texture2D(lapelThread,embroideredUv).r;
      float threadBand=mix(embroidery,sourcedThread,.88*threadReady);
      float gilt=max(.75*threadBand*smoothstep(.003,.009,hemDistance),piping);
      // 原画翻领是暗橄榄底布，压低旧色图的大块金黄反光。
      vec3 twillBase=vec3(.040,.026,.012)*(.44+.65*smoothstep(.014,.21,coatValue));
      vec3 silkGold=vec3(.23,.086,.018)*(.66+.30*smoothstep(.02,.21,coatValue));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(twillBase,silkGold,gilt),coatCloth);
      roughnessFactor=mix(roughnessFactor,.88-.30*gilt,coatCloth);
      // 马甲的酒红织物接续至衬衫外沿，保留金扣、衣襟与发辫的原色。
      float vestRed=diffuseColor.r/max(.006,diffuseColor.g);
      // 沿 V 形内襟边界限定织纹，胸口的暖肤色也可能达到同一红色比例。
      float vestInner=smoothstep(vestEdge-.002,vestEdge+.010,collarX);
      float vestCloth=vestInner*(1.-neckSkin)*smoothstep(2.13,2.86,vestRed)*(1.-smoothstep(.133,.170,sx))
        *smoothstep(.162,.260,sy)*(1.-smoothstep(.493,.546,sy))*smoothstep(.059,.105,rogueBind.z)
        *(1.-shirtBand)*(1.-coatCloth);
      // 原画是暗红底布上的同色纹样，强光时仍保留深色织物的褶皱。
      vec2 vestFlow=vec2(rogueBind.x+.12*rogueBind.z,sy-.23*rogueBind.z)*vec2(2.18,2.38);
      // 按衣片深度贴合原画暗红线纹，贴图加载完成前沿用程序纹样。
      vec2 vestThreadUv=vec2(rogueBind.x+.12*rogueBind.z,sy-.23*rogueBind.z)*vec2(23.,17.);
      float weaveRose=mix(rogueBrocade(vestFlow),texture2D(vestThread,vestThreadUv).r,.92*vestReady);
      float vestValue=dot(diffuseColor.rgb,vec3(.213,.715,.072));
      vec3 vestBurgundy=vec3(.083,.010,.010)*(.57+.64*smoothstep(.01,.19,vestValue));
      vec3 vestEmbroidery=vec3(.237,.032,.023)*(.63+.37*smoothstep(.02,.18,vestValue));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vestBurgundy,vestEmbroidery,weaveRose*.96),vestCloth*.85);
      roughnessFactor=mix(roughnessFactor,.89,vestCloth);
      // 原鼻部贴图包含侧影与高光。还原皮肤底色，鼻孔内壁继续沿用原纹理。
      vec2 noseCoord=rogueBind.xy-vec2(.001,.744);
      vec2 nostrilUV=(vec2(abs(noseCoord.x),noseCoord.y)-vec2(.009,-.009))/vec2(.004,.0024);
      float socketCore=exp(-dot(nostrilUV,nostrilUV));
      float noseZone=(1.-smoothstep(.48,1.22,length(noseCoord/vec2(.028,.047))))
        *smoothstep(.716,.731,sy)*smoothstep(.145,.18,rogueBind.z);
      float bareNose=noseZone*(1.-.91*smoothstep(.04,.90,socketCore));
      float noseWarm=exp(-dot(noseCoord/.019,noseCoord/.019));
      vec3 noseTone=mix(vec3(.46,.193,.094),vec3(.46,.132,.063),noseWarm);
      diffuseColor.rgb=mix(diffuseColor.rgb,noseTone,.56*bareNose);
      // 让鼻尖小范围接收场景高光，鼻翼两侧仍保留柔和过渡。
      vec3 noseSurface=(rogueBind-vec3(.001,.746,.203))/vec3(.013,.013,.022);
      float tipGloss=exp(-dot(noseSurface,noseSurface));
      roughnessFactor=mix(roughnessFactor,.39,tipGloss);
      // 鬓角与发顶保留暖栗色反光，不把背光染到眼球、皮肤或耳饰上。
      float hairBand=max(smoothstep(.875,.92,sy),smoothstep(.077,.111,sx)*smoothstep(.598,.682,sy)*(1.-sideSkin));
      // 额前沿原发旋向左梳起。绑定坐标使绒毛随头转动，远处滤去细丝。
      float browX=rogueBind.x;
      // 原画发根沿分缝偏向右上，额心到两侧是低频的拱形变化。
      float rootShape=exp(-pow(abs(browX-.018)/.040,2.));
      float rootY=.871+.012*rootShape+.0035*sin(48.*browX+.12)+.001*cos(138.*browX+.6);
      float hairDepth=sy-rootY;
      float hairU=browX+.46*hairDepth+6.*hairDepth*hairDepth;
      float strandU=hairU*640.+.22*sin(hairU*536.);
      float strandFade=1.-smoothstep(.18,.58,fwidth(strandU));
      float downy=sin(strandU*6.283)*strandFade;
      // 细丝在正常牌桌距离已小于像素，保留随分缝弯曲的小绺并过滤远景锯齿。
      float rootPixel=fwidth(hairU);
      float clump=sin(488.*hairU+.72*sin(227.*hairU))*(1.-smoothstep(.002,.006,rootPixel));
      float fringe=sin(1080.*hairU)*(1.-smoothstep(.001,.003,rootPixel));
      float tufts=.0011*clump+.0006*fringe+.0007*downy;
      float scalp=(1.-smoothstep(.038,.068,sx))*smoothstep(.129,.156,rogueBind.z)
        *(1.-smoothstep(.893,.913,sy));
      // 贴发处由稀到密，背光下仍让额头底色透过绒毛。
      float roots=smoothstep(-.013,.015,hairDepth+tufts)*scalp;
      vec3 chestnut=vec3(.032,.008,.003)*(.91+.27*downy+.26*sin(hairU*283.));
      diffuseColor.rgb=mix(diffuseColor.rgb,chestnut,.985*roots*roots);
      float amberEdge=pow(clamp(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.),2.8);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.18,.96,.87),hairBand);
      `:""}
    `).replace("#include <opaque_fragment>",`
      ${r?`
      // 眼窝旧网格的硬折会切断眉下高光。以眼角为基准重建渐变，保留环境光的左右差异。
      bool outerRight=rogueBind.x>.0034;
      vec3 socketCenter=outerRight?vec3(.05193,.79068,.15874):vec3(-.0451,.78658,.15513);
      vec3 socketDelta=rogueBind-socketCenter;
      float tailX=socketDelta.x*(outerRight?1.:-1.)/.0248;
      float lidY=(socketDelta.y-(outerRight?.16:.149)*tailX*.0248)/.0126;
      float contour=length(vec2(tailX*.83,lidY*(lidY<0.?.68:.52)));
      float blendEye=(1.-smoothstep(1.04,1.85,contour))*(1.-smoothstep(.019,.038,abs(socketDelta.z)));
      float browFold=lidY+.52*tailX*tailX;
      float creaseShade=exp(-pow(abs(browFold-1.8)*2.6,2.));
      float wingShade=smoothstep(.64,1.09,tailX)*(1.-smoothstep(.05,.42,abs(lidY-.85*(tailX-.87))));
      // 眼眶随皮肤接收环境光，只有靠近睫毛根的区域使用深色眼妆。
      float lashRoot=exp(-pow(abs(lidY-.54)*1.52,2.));
      vec3 shadowTone=mix(vec3(.46,.193,.088),vec3(.213,.075,.029),smoothstep(-1.17,1.1,lidY));
      shadowTone*=1.-.31*lashRoot;
      shadowTone*=1.-.26*creaseShade-.7*wingShade;
      shadowTone*=clamp(.77+.20*length(irradiance),.77,1.24);
      outgoingLight=mix(outgoingLight,shadowTone,blendEye*mix(.23,.55,smoothstep(-.84,.51,lidY)));
      // 原画上眼尾的眼线向太阳穴收尖，下眼缘保留暖棕色卧蚕阴影。
      float wingY=lidY-1.04*(tailX-.90);
      float wingTip=smoothstep(1.02,1.52,tailX);
      float wingWidth=mix(.36,.085,wingTip);
      float tailShade=smoothstep(.62,.86,tailX)*(1.-smoothstep(1.15,1.52,tailX))
        *(1.-smoothstep(.035,wingWidth,abs(wingY)))*(1.-smoothstep(.014,.036,abs(socketDelta.z)));
      float underEye=exp(-pow(abs(lidY+.78-.49*tailX*tailX)*3.8,2.))
        *(1.-smoothstep(.74,1.12,abs(tailX)))*blendEye;
      // 眉骨下的暖影沿眼裂外轮廓展开，内眼角保留鼻梁反光，眼尾增加眼窝深度。
      float socketArch=lidY+.59*tailX*tailX;
      float upperFold=exp(-pow(abs(socketArch-1.06)*3.9,2.));
      float eyeShade=smoothstep(.14,.65,socketArch)*(1.-smoothstep(.86,1.84,socketArch));
      float orbitalMask=(1.-smoothstep(.84,1.28,abs(tailX)))*(1.-smoothstep(.014,.034,abs(socketDelta.z)));
      // 下睫根部的眼影沿外眼角渐宽，向颧骨自然淡出。
      float kohlY=lidY+.94-.60*tailX*tailX;
      float kohl=smoothstep(-.52,.55,tailX)*exp(-pow(abs(kohlY)*2.55,2.))*orbitalMask;
      outgoingLight*=1.-.53*underEye;
      // 将下睫根的暗影向外眼角集中，内眼角保留原有湿线。
      float lashFan=smoothstep(.20,.62,tailX)*(1.-smoothstep(.98,1.23,tailX));
      float lashRootPattern=.74+.26*sin(22.*tailX+5.*kohlY)*(1.-smoothstep(.08,.26,fwidth(tailX)));
      outgoingLight*=1.-kohl*vec3(.61,.74,.75);
      outgoingLight*=1.-.37*lashFan*lashRootPattern*exp(-pow(abs(kohlY+.15)*3.2,2.))*orbitalMask;
      outgoingLight*=1.-orbitalMask*(.36*eyeShade+.20*upperFold)*vec3(.88,1.06,1.13);
      outgoingLight=mix(outgoingLight,vec3(.012,.003,.002),.94*tailShade);
      // 在原模型的绑定空间区分面颊、唇红和发际线，转头时遮罩与皮肤同步。
      // 颧骨与耳前暗部用较宽衰减带衔接，侧面保留真实体积。
      float complexion=(1.-smoothstep(.069,.104,sx))*smoothstep(.643,.687,sy)
        *(1.-smoothstep(.853,.881,sy))*smoothstep(.094,.141,rogueBind.z);
      float lipDistance=length((rogueBind.xy-vec2(.002,.705))/vec2(.034,.014));
      // 鼻唇区的皮肤着色从动态唇弓外侧开始，唇峰保持本身的材质。
      float lipBorder=.7046+rogueLipEdge(rogueBind.x-.0034,rogueLipMotion.x);
      float upperSkin=smoothstep(lipBorder-.001,lipBorder+.002,sy);
      float bareSkin=complexion*smoothstep(.75,1.22,lipDistance)*(1.-roots)
        *max(upperSkin,max(1.-smoothstep(.690,.701,sy),smoothstep(.021,.031,abs(rogueBind.x-.0034))));
      // 保持纹理亮暗顺序，压缩被暖灯叠加放大的红色，暗处按实际环境照度回填。
      float skinLight=dot(outgoingLight,vec3(.213,.715,.072));
      float pigment=smoothstep(.007,.068,skinLight);
      float indirect=clamp(length(irradiance)*.27,.18,1.);
      float softFill=indirect*pigment*(1.-smoothstep(.15,.72,skinLight));
      vec3 balanced=mix(outgoingLight,vec3(skinLight),.12*pigment);
      // 原画脸部阴影有明显的体积感，降低均匀补光并保留暖色反射。
      balanced+=sqrt(max(outgoingLight,vec3(0.)))*vec3(.28,.34,.30)*softFill;
      balanced/=1.+.36*max(0.,skinLight-.33);
      // 眉骨下方和鼻梁两侧形成连续的眼窝阴影，向脸颊外侧渐隐，避开活动眼球和睫毛。
      vec2 hollowUv=vec2(tailX*.76,(lidY-.19+.32*tailX*tailX)*.54);
      float hollow=(1.-smoothstep(.38,1.31,length(hollowUv)))*(1.-smoothstep(.018,.041,abs(socketDelta.z)));
      float browShade=smoothstep(-.48,.9,lidY);
      balanced*=1.-hollow*vec3(.38,.48,.51)*(.72+.28*browShade);
      // 暖光下保留额头和颧骨的颜色；暗部只抬起低亮度皮肤，不改变眉毛和发际线。
      float skinMid=smoothstep(.021,.13,skinLight)*(1.-smoothstep(.2,.61,skinLight));
      float highlight=smoothstep(.21,.76,skinLight);
      // 将额头与鼻梁的高亮还原到原画的暖陶色，压住顶光下发黄的皮肤。
      balanced*=mix(vec3(.96,.87,.83),vec3(.59,.365,.315),highlight);
      balanced+=vec3(.042,.016,.008)*skinMid*(1.-hollow);
      // 酒馆顶灯下保留暖棕肤色，背光侧颊部由周围皮肤提供反射色，避开眼窝和唇线。
      float blush=smoothstep(.021,.05,sx)*(1.-smoothstep(.074,.103,sx))
        *smoothstep(.671,.711,sy)*(1.-smoothstep(.744,.777,sy));
      balanced=mix(balanced,vec3(.32,.105,.052)*(.58+.42*indirect),.35*blush);
      // 额头保留发旋下的柔和遮光，颧骨的血色沿鼻梁向两侧渐退。
      float foreheadWarm=smoothstep(.797,.857,sy)*(1.-smoothstep(.048,.087,sx));
      vec2 flushUV=vec2((sx-.044)/.052,(sy-.746)/.030);
      float flush=exp(-dot(flushUV,flushUV))*smoothstep(.023,.19,skinLight);
      balanced*=1.-vec3(.16,.24,.23)*foreheadWarm;
      balanced*=1.-vec3(.0,.15,.13)*flush;
      balanced+=vec3(.043,.004,.002)*flush*indirect;
      // 使用已有面部纹理的明暗细节还原皮肤层次，屏幕像素不足时自动退回平滑底色。
      float skinDetail=dot(diffuseColor.rgb,vec3(.213,.715,.072));
      float skinContrast=smoothstep(.045,.30,skinDetail);
      balanced*=mix(.79,1.03,skinContrast);
      balanced=mix(balanced,balanced*vec3(.88,.94,.98),.56);
      outgoingLight=mix(outgoingLight,balanced,bareSkin);
      // 暖色间接光只进入背光颌缘，口角和耳饰仍使用原材质。
      outgoingLight+=vec3(.031,.012,.006)*jawSkin*indirect*(1.-smoothstep(.035,.19,skinLight));
      // 颏下漫反射平滑过渡到颈侧。保留灯光方向并限制正对灯光的锁骨亮度。
      float underChin=smoothstep(.566,.656,sy);
      vec3 throatLight=outgoingLight/(1.+1.05*max(0.,skinLight-.12));
      throatLight*=vec3(.90,.82,.82)*(.80+.20*smoothstep(.48,.575,sy)-.27*underChin);
      throatLight+=vec3(.088,.036,.019)*indirect*(1.-smoothstep(.06,.34,skinLight));
      outgoingLight=mix(outgoingLight,throatLight*vec3(.86,.92,.94)*(1.+.78*anatomy),neckSkin);
      // 暖光从内襟反射到折面，保留背光深度，避免原图暗线与实时阴影叠黑。
      vec3 linenLight=outgoingLight/(1.+.82*max(0.,skinLight-.22));
      // 原画折面保留暖光，低饱和彩色反射在亚麻上柔和衰减。
      float coolLinen=smoothstep(-.05,.13,linenLight.b-linenLight.r);
      linenLight=mix(linenLight,linenLight*vec3(1.13,.88,.62),coolLinen*.87);
      linenLight+=vec3(.17,.083,.036)*seamLight*indirect*(1.-smoothstep(.02,.32,skinLight));
      // 缝底的间接反射与领面的直射高光分离，保留折痕深度。
      linenLight+=vec3(.165,.082,.034)*creaseBand*(1.-smoothstep(.016,.22,skinLight));
      outgoingLight=mix(outgoingLight,linenLight,shirtBand);
      // 依原画压暗大面积织物，高亮纹样仍比底布明亮，避免浅绿涂漆的观感。
      float coatLuma=dot(outgoingLight,vec3(.213,.715,.072));
      float coatTone=smoothstep(.08,.48,coatLuma);
      outgoingLight*=mix(vec3(1.),mix(vec3(.72,.65,.57),vec3(.74,.67,.59),coatTone),coatCloth);
      // 亚麻衬领沿现有色图轻微降低过曝，保留布面折线。
      outgoingLight*=mix(vec3(1.),vec3(.87,.88,.84),shirtBand);
      // 颊部纹理跟随蒙皮前的位置。低分辨率下由多级纹理过滤细节，鼻翼折返处自然衰减。
      vec2 pigmentUv=(rogueBind.xy-vec2(-.096,.696))/vec2(.192,.096);
      float freckles=texture2D(cheekPigment,pigmentUv).r;
      float cheekSkin=smoothstep(.113,.146,rogueBind.z)*bareSkin*(1.-smoothstep(.769,.779,sy));
      // 面颊中段的原画雀斑由面部投影提供，侧端保留补充纹理。
      float freckleFallback=mix(1.,.42,referenceReady*(1.-smoothstep(.045,.082,sx)));
      outgoingLight*=1.-freckles*cheekSkin*freckleFallback*vec3(.98,1.48,1.55);
      // 痣沿颧骨表面取三维距离，转头时自然缩短，远座按像素足迹衰减。
      vec3 moleDelta=(rogueBind-vec3(.0738,.759,.155))*vec3(.94,1.,.55);
      float moleDistance=length(moleDelta);
      float molePixel=max(.00025,fwidth(moleDistance));
      float mole=(1.-smoothstep(.00135-molePixel*.38,.00355+molePixel*.48,moleDistance))
        *(1.-smoothstep(.002,.007,molePixel));
      outgoingLight=mix(outgoingLight,vec3(.085,.019,.008)*(.55+.45*indirect),.82*mole);
      // 朝下的鼻底接收面颊反射。光越强补偿越小，留出鼻孔与唇峰。
      float underNose=(1.-smoothstep(.733,.749,sy))*bareNose;
      float softBounce=(1.-smoothstep(.025,.21,skinLight))*(.36+.64*indirect);
      outgoingLight+=vec3(.29,.12,.055)*underNose*softBounce;
      // 眉头处纤维近乎直立，向外顺着眉弓倾斜。像素不足时回到原图。
      float browOut=abs(rogueBind.x-.0034);
      float browArch=.826+.010*smoothstep(.018,.058,browOut)-.014*smoothstep(.059,.09,browOut);
      float browHeight=sy-browArch;
      float browMask=(1.-smoothstep(.005,.013,abs(browHeight)))*smoothstep(.009,.02,browOut)
        *(1.-smoothstep(.072,.087,browOut))*smoothstep(.117,.145,rogueBind.z);
      float grainU=(browOut-browHeight*(.25+smoothstep(.014,.07,browOut)*1.6))*528.;
      float detailFade=1.-smoothstep(.23,.56,fwidth(grainU));
      float strokes=sin(6.283*grainU+.57*sin(8.2*grainU))*.65+.35*sin(4.19*grainU);
      float browHair=browMask*(1.-smoothstep(.09,.22,skinLight));
      // 眉头的短毛沿鼻梁向外疏开，眉峰保留毛束，避免内缘出现实心色块。
      float rootFade=1.-smoothstep(.010,.021,browOut);
      outgoingLight*=1.+(.35*strokes*detailFade-.29)*browHair*(1.-rootFade);
      // 外侧短绒在原眉毛上缘形成细碎轮廓，近景可见，远处按像素覆盖率淡出。
      float strands=smoothstep(.09,.83,strokes)*detailFade*browMask*(1.-rootFade);
      outgoingLight*=1.-.27*strands*(1.-smoothstep(.12,.28,skinLight));
      // 沿发际线收掉原图的青绿底色。耳环和眼妆保留各自的反射。
      // 两侧鬓角起点不同，按蒙皮深度隔开眼尾和鬓发。保留耳饰和衣领的原色。
      float templeStart=outerRight?.086:.078;
      float temple=smoothstep(templeStart-.007,templeStart+.008,sx)
        *smoothstep(.762,.806,sy)*smoothstep(.119,.144,rogueBind.z);
      float coolLock=smoothstep(.42,.82,outgoingLight.g/(outgoingLight.r+.009));
      float lockValue=dot(outgoingLight,vec3(.213,.715,.072));
      outgoingLight=mix(outgoingLight,lockValue*vec3(1.44,.58,.34),hairBand*coolLock*.88);
      // 旧贴图上的绿灰光斑以栗色还原，明暗仍取自当前光照。
      outgoingLight=mix(outgoingLight,lockValue*vec3(1.62,.49,.22),temple*coolLock*.94);
      outgoingLight+=vec3(.048,.017,.006)*hairBand*amberEdge;
      // 原发块仅在头顶和鬓角压缩烘焙亮带，沿发束保留栗色反光，避开眉骨和耳饰。
      float crownCoat=smoothstep(.86,.916,sy)*smoothstep(.063,.132,rogueBind.z);
      float sideCoat=smoothstep(.089,.128,sx)*smoothstep(.759,.822,sy)*smoothstep(.041,.106,rogueBind.z);
      // 外卷伸在脸颊以外，向后绕回耳根；压低原发块浅色端面的烘焙高光。
      float freeCurl=(1.-smoothstep(-.232,-.18,rogueBind.x))*smoothstep(.60,.666,sy)
        *(1.-smoothstep(.79,.838,sy));
      // 耳后原发块的烘焙浅斑压回深栗底色，遮罩止于面颊和耳钉后侧。
      float behindEar=smoothstep(.111,.151,sx)*smoothstep(.627,.734,sy)
        *(1.-smoothstep(.044,.112,rogueBind.z));
      float capBack=smoothstep(.811,.914,sy)*(1.-smoothstep(.012,.119,rogueBind.z));
      // 左耳后的原投影夹有肤色和金边，按发束深度隔离，避免串到真实耳廓。
      float beneathHoop=smoothstep(.093,.124,-rogueBind.x)*smoothstep(.618,.667,sy)
        *(1.-smoothstep(.755,.796,sy))*smoothstep(.015,.052,rogueBind.z);
      // 右耳后发帽也带旧耳饰的金色投影，沿耳根至颈后的深度淡出，独立耳环不参与。
      float rightNape=smoothstep(.061,.091,rogueBind.x)*smoothstep(.624,.676,sy)
        *(1.-smoothstep(.744,.792,sy))*(1.-smoothstep(.064,.103,rogueBind.z));
      beneathHoop=max(beneathHoop,rightNape);
      float underLocks=max(beneathHoop,max(behindEar,capBack));
      outgoingLight=mix(outgoingLight,vec3(.085,.024,.012)*(.5+.5*indirect),.83*beneathHoop);
      float lockCover=max(underLocks,max(freeCurl,max(crownCoat,sideCoat)));
      outgoingLight*=1.-.75*underLocks;
      outgoingLight*=1.-.67*freeCurl;
      float lockLuma=dot(outgoingLight,vec3(.28,.6,.12));
      vec3 mahogany=vec3(1.52,.52,.24)*lockLuma/(1.+1.9*lockLuma);
      outgoingLight=mix(outgoingLight,mahogany,.78*lockCover);
      // 额前原发梢高出额骨约三厘米，按真实深度区分发丝与眉骨，去掉贴图背面的灰白亮边。
      float fringeDepth=smoothstep(.177,.193,rogueBind.z);
      float fringeLine=abs(rogueBind.x+.043+.45*(sy-.846));
      float fringeTip=fringeDepth*(1.-smoothstep(.009,.023,fringeLine))
        *smoothstep(.815,.841,sy)*(1.-smoothstep(.876,.9,sy));
      float curlU=(rogueBind.x+.45*sy+.13*rogueBind.z)*617.;
      float curlFiber=sin(6.283*curlU)*(1.-smoothstep(.12,.51,fwidth(curlU)));
      vec3 fringeTone=vec3(.041,.011,.005)*(1.+.22*curlFiber+.53*amberEdge);
      outgoingLight=mix(outgoingLight,fringeTone,.95*fringeTip);
      // 辫面反射来自衣领附近的环境光，保留明度并约束绿灰反光的色相。
      float braidLight=dot(outgoingLight,vec3(.213,.715,.072));
      // 深栗底色与上方卷发衔接，只让每股朝光的脊线保留铜色亮边。
      float glint=pow(ridge,5.)*(.76+.24*fiber);
      vec3 braidTone=vec3(1.88,.412,.142)*braidLight*(.25+.37*glint);
      outgoingLight=mix(outgoingLight,braidTone,.97*braid.z);
      // 消除额头皮肤高光在深色发根下形成的灰绿色带。
      outgoingLight=mix(outgoingLight,chestnut+vec3(.012,.003,.001)*amberEdge,.82*roots*roots);
      `:""}
      ${r?`
      // 用眼距横向定位，纵向按原画眼线、鼻尖、唇线、下巴分段对齐。
      float referenceX=518.+(rogueBind.x-.0034)*627.;
      float referenceY=sy>.789?207.-(sy-.789)*684.:
        sy>.744?mix(240.,207.,(sy-.744)/.045):
        sy>.705?mix(263.,240.,(sy-.705)/.039):mix(296.,263.,(sy-.637)/.068);
      vec2 referenceUv=(vec2(referenceX,referenceY)-vec2(440.,140.))/vec2(160.,167.);
      // 软遮罩避开角膜、发丝和耳根；远侧颞部与下颌继续使用原贴图。
      float sideView=smoothstep(.28,.79,normal.z);
      float faceMap=bareSkin*(1.-smoothstep(.066,.096,sx))*(1.-.88*blendEye)
        *mix(.57,1.,sideView);
      // 用原画上眼窝的棕色中间调衔接眉骨与上睑；低亮的眉毛与睫缘仍由各自材质绘制。
      vec2 warmSocketUv=referenceUv+vec2(0.,-1.5/167.);
      vec3 paintedOrbit=texture2D(faceReference,warmSocketUv).rgb;
      float orbitValue=dot(paintedOrbit,vec3(.213,.715,.072));
      float orbitArc=smoothstep(.53,.92,socketArch)*(1.-smoothstep(1.45,2.22,socketArch));
      float orbitTransfer=orbitArc*orbitalMask*smoothstep(.048,.092,orbitValue)
        *smoothstep(.39,.83,normal.z)*referenceReady;
      vec3 orbitWarm=paintedOrbit*clamp(.78+.25*skinLight,.78,1.12);
      outgoingLight=mix(outgoingLight,orbitWarm,.71*orbitTransfer);
      // 唇缘留给口型动画，眉区另行完整采样以覆盖旧眉纹。
      float browGuard=smoothstep(.010,.019,sx)*(1.-smoothstep(.070,.091,sx))
        *smoothstep(.797,.813,sy)*(1.-smoothstep(.849,.861,sy));
      float lipGuard=1.-smoothstep(.75,1.28,length((rogueBind.xy-vec2(.0034,.705))/vec2(.043,.020)));
      faceMap*=smoothstep(.623,.653,sy)*(1.-smoothstep(.849,.879,sy))*(1.-browGuard)*(1.-lipGuard);
      // 原画的下颌轮廓外是深色背景。侧面按下颌深度逐渐退出正面投影，
      // 让耳前皮肤延续自身受光，转头时不会把原画轮廓印在脸上。
      float jawTurn=smoothstep(.029,.062,sx)*(1.-smoothstep(.697,.748,sy));
      faceMap*=mix(1.,smoothstep(.120,.154,rogueBind.z),jawTurn);
      vec3 paintedSkin=texture2D(faceReference,referenceUv).rgb;
      float paintedValue=dot(paintedSkin,vec3(.213,.715,.072));
      float referenceSkinMask=smoothstep(.031,.085,paintedValue);
      float lightingMix=clamp(.77+.33*skinLight,.77,1.18);
      // 鼻尖与鼻翼依靠当前曲面受光，不在鼻尖投射带硬边的固定原画高光。
      float paintedNose=1.-smoothstep(.36,1.46,length((rogueBind.xy-vec2(.001,.744))/vec2(.024,.027)));
      outgoingLight=mix(outgoingLight,paintedSkin*lightingMix,faceMap*referenceSkinMask*.97*(1.-paintedNose)*referenceReady);
      // 提取原画中细小的深色斑点，保留三维曲面对大尺度明暗的响应。
      vec2 freckleStep=vec2(1.8/160.,1.8/167.);
      vec3 skinNeighborhood=.25*(texture2D(faceReference,referenceUv+vec2(freckleStep.x,0.)).rgb
        +texture2D(faceReference,referenceUv-vec2(freckleStep.x,0.)).rgb
        +texture2D(faceReference,referenceUv+vec2(0.,freckleStep.y)).rgb
        +texture2D(faceReference,referenceUv-vec2(0.,freckleStep.y)).rgb);
      float originalSpot=dot(skinNeighborhood-paintedSkin,vec3(.213,.715,.072));
      float fineFreckles=smoothstep(.014,.087,originalSpot)
        *smoothstep(.731,.747,sy)*(1.-smoothstep(.773,.785,sy))
        *(1.-smoothstep(.069,.091,sx))*bareSkin*(1.-blendEye)*(1.-paintedNose);
      // 屏幕像素不足时渐隐细雀斑，避免移动过程中出现一闪一闪的深色噪点。
      float referenceFootprint=max(fwidth(referenceX),fwidth(referenceY));
      outgoingLight*=1.-.52*fineFreckles*referenceSkinMask
        *(1.-smoothstep(.55,1.65,referenceFootprint))*referenceReady;
      // 颧骨亮面保留曲面的光照方向，使用原画的暖色过渡压低实拍中孤立的高亮色块。
      float cheekPeak=exp(-dot(vec2((sx-.061)/.033,(sy-.754)/.024),vec2((sx-.061)/.033,(sy-.754)/.024)));
      float cheekLuma=dot(outgoingLight,vec3(.213,.715,.072));
      float cheekHighlight=cheekPeak*smoothstep(.15,.34,cheekLuma)*smoothstep(.113,.147,rogueBind.z)
        *bareSkin*(1.-blendEye)*(1.-mole);
      outgoingLight=mix(outgoingLight,outgoingLight*vec3(.84,.78,.74),.67*cheekHighlight);
      // 面颊下方用柔和反射连接颧骨与下颌，保留立体感并缓和口角外侧的凹影。
      vec2 lowerCheekUv=vec2((sx-.058)/.023,(sy-.711)/.027);
      float cheekFill=exp(-dot(lowerCheekUv,lowerCheekUv))*smoothstep(.104,.141,rogueBind.z)
        *bareSkin*(1.-smoothstep(.16,.37,cheekLuma))*(1.-.55*faceMap*referenceReady);
      outgoingLight+=vec3(.121,.057,.034)*cheekFill*(.65+.35*indirect);
      // 对齐后原画两侧颊部暗带不对称，沿表面压低眼下的过强亮度。
      vec2 leftCheekUv=(rogueBind.xy-vec2(-.062,.736))/vec2(.031,.039);
      vec2 nearNoseUv=(rogueBind.xy-vec2(.022,.732))/vec2(.016,.023);
      float portraitShade=.26*exp(-dot(leftCheekUv,leftCheekUv))+.28*exp(-dot(nearNoseUv,nearNoseUv));
      outgoingLight*=1.-portraitShade*smoothstep(.117,.153,rogueBind.z)*bareSkin*(1.-blendEye);
      // 人中采用原画鼻底至唇峰之间的肤色，让高光从鼻下渐入上唇。
      float grooveY=mix(253.,246.,smoothstep(.714,.733,sy));
      vec2 grooveUv=(vec2(referenceX,grooveY)-vec2(440.,140.))/vec2(160.,167.);
      vec3 grooveColor=texture2D(faceReference,grooveUv).rgb*lightingMix;
      // 人中起点沿两侧唇峰上移，避免用肤色覆写唇红。
      float grooveMask=smoothstep(lipBorder-.0006,lipBorder+.004,sy)*(1.-smoothstep(.725,.737,sy))
        *(1.-smoothstep(.011,.026,abs(rogueBind.x-.002)))*smoothstep(.144,.170,rogueBind.z);
      outgoingLight=mix(outgoingLight,grooveColor,.78*grooveMask*referenceReady);
      // 原画人中暖而哑，压低旧色图在唇峰上方留下的浅色硬边。
      vec2 upperSeam=(rogueBind.xy-vec2(.0034,.717))/vec2(.024,.008);
      float paleRidge=exp(-dot(upperSeam,upperSeam))*smoothstep(.153,.175,rogueBind.z)
        *smoothstep(.15,.34,dot(outgoingLight,vec3(.213,.715,.072)));
      outgoingLight*=1.-vec3(.10,.20,.23)*paleRidge;

      // 鼻翼褶皱的投影保留暗芯，只抬亮鼻孔外侧与面颊相接的位置。
      float alaX=abs(rogueBind.x-.001);
      float wingFade=smoothstep(.010,.016,alaX)*(1.-smoothstep(.022,.033,alaX))
        *smoothstep(.723,.739,sy)*(1.-smoothstep(.748,.762,sy))*smoothstep(.145,.174,rogueBind.z);
      vec3 wingColor=texture2D(faceReference,referenceUv+vec2(sign(rogueBind.x-.001)*.042,-.008)).rgb*lightingMix;
      outgoingLight=mix(outgoingLight,wingColor,.25*wingFade*referenceReady);
      // 在真正的唇线外侧柔化旧贴图折痕，取原画相邻皮肤色而不覆盖嘴角暗芯。
      float smileX=abs(rogueBind.x-.0034);
      float smileFold=(1.-smoothstep(.006,.025,abs(smileX-.042)))
        *smoothstep(.030,.035,smileX)*(1.-smoothstep(.718,.735,sy))
        *smoothstep(.686,.700,sy)*smoothstep(.119,.153,rogueBind.z);
      vec2 smileSkinUv=referenceUv+vec2(sign(rogueBind.x-.0034)*.029,-.021);
      vec3 smileSkin=texture2D(faceReference,smileSkinUv).rgb*lightingMix;
      float smileValue=dot(outgoingLight,vec3(.213,.715,.072));
      float smileSourceValue=dot(smileSkin,vec3(.213,.715,.072));
      // 优先淡化嘴角外侧的宽暗折痕，保留窄唇缝末端。
      float oldCrease=smoothstep(.003,.042,smileSourceValue-smileValue);
      outgoingLight=mix(outgoingLight,smileSkin,.81*smileFold*oldCrease*referenceReady);
      // 唇色取原画的暖红比例，保持活动嘴唇自身的明暗及唇缝遮挡。
      vec2 lipReference=vec2(515.+(rogueBind.x-.0034)*690.,261.-(sy-.705)*640.);
      vec3 referenceLip=texture2D(faceReference,(lipReference-vec2(440.,140.))/vec2(160.,167.)).rgb;
      float lipRed=referenceLip.r/max(.025,referenceLip.g);
      float lipShapeMask=(1.-smoothstep(.73,1.02,length((rogueBind.xy-vec2(.0034,.704))/vec2(.029,.016))))
        *smoothstep(.152,.172,rogueBind.z)*smoothstep(2.9,4.6,lipRed);
      // 只采用色度，避免原画中的固定唇缝与说话时的唇缝叠在一起。
      float outputLipValue=dot(outgoingLight,vec3(.213,.715,.072));
      float referenceLipValue=dot(referenceLip,vec3(.213,.715,.072));
      vec3 lipChroma=referenceLip*min(2.0,outputLipValue/max(.032,referenceLipValue));
      outgoingLight=mix(outgoingLight,lipChroma,.43*lipShapeMask*referenceReady);
      // 合唇时取原画唇红的成对采样，减少固定明暗造成的视觉偏斜。
      vec2 reflectedLipUv=(vec2(1030.-lipReference.x,lipReference.y)-vec2(440.,140.))/vec2(160.,167.);
      vec3 balancedLip=.5*(referenceLip+texture2D(faceReference,reflectedLipUv).rgb);
      float restPaint=1.-smoothstep(.001,.006,rogueLipMotion.x);
      // 排除中央唇缝的暗芯，张口时逐渐回到原有动画材质。
      float lipSurface=(1.-smoothstep(.700,.705,sy))*smoothstep(.047,.12,referenceLipValue)*lipShapeMask
        *smoothstep(.42,.84,normal.z)*referenceReady;
      // 压低下唇过亮的横带，保留原画中央小范围反射。
      vec3 lipTone=balancedLip*lightingMix;
      outgoingLight=mix(outgoingLight,lipTone,.65*restPaint*lipSurface);
      outgoingLight*=1.-vec3(.10,.28,.25)*restPaint*lipSurface*smoothstep(.10,.32,outputLipValue);


      // 以眼线为参照，将原画整段眉形和邻近皮肤映射到同一蒙皮表面，覆盖旧眉边缘。
      float browOffset=7.0-2.2*smoothstep(.042,.079,sx);
      float browDistance=abs(rogueBind.x-.0034);
      // 以原画眉心至眉峰的采样位置为轴，增厚眉头，向外侧眉尾逐渐恢复原宽度。
      float browSampleY=referenceY+browOffset;
      float browCenterY=195.-15.*smoothstep(.015,.066,browDistance)
        +8.*smoothstep(.066,.088,browDistance);
      float browFullness=(1.-smoothstep(.026,.066,browDistance))
        *(1.-smoothstep(7.,15.,abs(browSampleY-browCenterY)));
      browSampleY=mix(browSampleY,browCenterY,.43*browFullness);
      float browTail=smoothstep(.059,.078,browDistance);
      // 将眉峰的抬升分摊到两侧，用连续弧线接上眉尾。
      float browPeakShift=exp(-pow(abs(browDistance-.061)/.021,2.));
      float browBand=1.-smoothstep(7.,15.,abs(browSampleY-browCenterY));
      browSampleY+=(4.1*browPeakShift-1.4*browTail)*browBand;
      vec2 browUv=(vec2(referenceX,browSampleY)-vec2(440.,140.))/vec2(160.,167.);
      vec3 paintedBrow=texture2D(faceReference,browUv).rgb;
      // 从眉间向鬓角过渡，靠发根和眼窝处退回各自的材质。
      float browTransfer=smoothstep(.004,.012,sx)*(1.-smoothstep(.072,.092,sx))
        *smoothstep(.796,.809,sy)*(1.-smoothstep(.852,.877,sy))
        *smoothstep(.117,.147,rogueBind.z)*(1.-roots)*(1.-.33*blendEye);
      // 眉形偏移后，采样位置可能落入原画瞳孔。按原画眉弓下缘渐隐，
      // 避免把原画角膜上的灯影带到活动上睑。
      float browFloor=min(202.,browCenterY+18.);
      browTransfer*=1.-smoothstep(browFloor-12.,browFloor,browSampleY);
      // 只在眉毛周围保留原画皮肤对旧眉边缘的覆盖；额头亮度沿原曲面过渡。
      const vec3 skinLuminance=vec3(.213,.715,.072);
      float browValue=dot(paintedBrow,skinLuminance);
      float browInk=1.-smoothstep(.055,.13,browValue);
      float upperBrow=smoothstep(.830,.855,sy)*(1.-browInk);
      vec3 browColor=paintedBrow*lightingMix*(1.-.23*browInk);
      float existingValue=dot(outgoingLight,skinLuminance);
      float transferredValue=dot(browColor,skinLuminance);
      float excess=max(0.,transferredValue-existingValue-.025);
      // 排除旧眉暗芯，避免在擦除旧眉时留下重边。
      float smoothSkin=smoothstep(.075,.155,existingValue);
      browColor*=1.-upperBrow*smoothSkin*.92*excess/max(.025,transferredValue);
      outgoingLight=mix(outgoingLight,browColor,browTransfer*.95*referenceReady);
      // 按前卷遮蔽范围压住旧色图的额顶亮带，阴影在发际线向眉间连续淡出。
      float hairlineShade=smoothstep(.848,.881,sy)*(1.-smoothstep(.923,.959,sy))
        *(1.-smoothstep(.046,.083,sx))*smoothstep(.117,.147,rogueBind.z);
      // 稳定额顶高光的亮度，暗发仍保留自身反射。
      float foreheadValue=dot(outgoingLight,vec3(.213,.715,.072));
      // 发根遮蔽最靠近旧亮带的位置，额心仍保留原画的暖色过渡。
      float hairlineCore=hairlineShade*smoothstep(-.016,.013,hairDepth);
      outgoingLight*=1.-(.49*hairlineShade+.24*hairlineCore)*smoothstep(.048,.28,foreheadValue);
      // 用原画露出的额头色带替换旧贴图的黄边；继承实际曲面的照度。
      float foreheadX=clamp(527.+(rogueBind.x-.004)*385.,515.,544.);
      float foreheadY=mix(172.,151.,smoothstep(.845,.890,sy));
      vec2 foreheadUv=(vec2(foreheadX,foreheadY)-vec2(440.,140.))/vec2(160.,167.);
      vec3 foreheadPaint=texture2D(faceReference,foreheadUv).rgb*lightingMix;
      float foreheadMask=smoothstep(.842,.860,sy)*(1.-smoothstep(.899,.924,sy))
        *smoothstep(.115,.149,rogueBind.z)*(1.-smoothstep(.034,.070,abs(rogueBind.x-.008)));
      // 发根绒毛及眉峰保留自己的着色，肤色从额心向两边自然淡出。
      foreheadMask*=(1.-roots)*(1.-.68*browTransfer);
      outgoingLight=mix(outgoingLight,foreheadPaint,.82*foreheadMask*referenceReady);
      // 耳前来自旧色图的饱和红影沿颧面柔和淡出，保留痣与下颌深度。
      float cheekEdge=smoothstep(.043,.077,sx)*(1.-smoothstep(.083,.106,sx))
        *smoothstep(.682,.723,sy)*(1.-smoothstep(.759,.795,sy))*smoothstep(.100,.138,rogueBind.z);
      float redEdge=smoothstep(.25,.61,(outgoingLight.r-outgoingLight.g)/max(.05,outgoingLight.r));
      outgoingLight=mix(outgoingLight,outgoingLight*vec3(.91,1.12,1.12),cheekEdge*redEdge*.77);

      `:""}
      // 背面两套材质使用相同的栗色底层，保留由曲面朝向产生的宽光带。
      float backGlow=clamp(dot(normal,normalize(vec3(-.36,.66,.71))),0.,1.);
      vec3 backTone=vec3(.045,.012,.005)*(.42+.96*backGlow);
      outgoingLight=mix(outgoingLight,backTone,.77*hairUndercoat*smoothstep(.41,.63,sy));
      #include <opaque_fragment>
    `),r&&(g.fragmentShader=St+g.fragmentShader.replace("#include <normal_fragment_begin>",`
        vec3 braid=braidFrame(rogueBind);
        // 发丝沿每股弧线聚拢，叠加细小的非等距变化，远景衰减。
        float strand=braid.y*15.8+.73*sin(braid.x*4.+braid.y*2.)+.22*sin(23.*braid.y);
        float fiber=(.59*sin(strand*6.283)+.41*sin(strand*4.17+braid.x*9.))
          *(1.-smoothstep(.22,.64,fwidth(strand)));
        float ridge=.5+.5*cos(braid.y*6.283);
        // 交叠处压暗，细丝在隆起处捕光。低分辨率下保留大股的明暗。
        float groove=smoothstep(.01,.22,ridge);
        vec3 auburn=vec3(.102,.023,.009)*(.19+.87*ridge+.19*fiber)*(.53+.47*groove);
        diffuseColor.rgb=mix(diffuseColor.rgb,auburn,braid.z);
        roughnessFactor=mix(roughnessFactor,.59,braid.z);
        #include <normal_fragment_begin>
      `)),b&&(g.uniforms.lapelThread={value:b},g.uniforms.threadReady=x,g.fragmentShader=`uniform sampler2D lapelThread; uniform float threadReady;
`+g.fragmentShader),m&&(g.uniforms.vestThread={value:m},g.uniforms.vestReady=h,g.fragmentShader=`uniform sampler2D vestThread; uniform float vestReady;
`+g.fragmentShader),o&&(g.uniforms.faceReference={value:o},g.uniforms.referenceReady=n,g.uniforms.rogueLipMotion=g.uniforms.articulation??{value:new Y},g.fragmentShader=Tt+`uniform sampler2D faceReference; uniform float referenceReady; uniform vec3 rogueLipMotion;
`+g.fragmentShader),l&&(g.uniforms.cheekPigment={value:i},g.fragmentShader=`uniform sampler2D cheekPigment;
`+g.fragmentShader,g.uniforms.orbitAtlas={value:l},g.uniforms.orbitReady=d,g.fragmentShader=`uniform sampler2D orbitAtlas; uniform float orbitReady;
`+g.fragmentShader.replace("#include <map_fragment>",`
        #include <map_fragment>
        vec2 orbitUv=(rogueBind.xy-vec2(-.08,.826))*vec2(6.25,-12.5);
        // 以活动眼球的绑定位置构造椭圆眼窝。贴图边界只负责防止越界采样。
        bool rightOrbit=rogueBind.x>.0034;
        vec2 centerUv=rightOrbit?vec2(.82456,.4415):vec2(.21813,.49275);
        vec2 localUv=orbitUv-centerUv;
        float outerU=localUv.x*(rightOrbit?1.:-1.)/.12875;
        float below=localUv.y+.2575*outerU*(rightOrbit?.14:.105);
        float socketRadius=length(vec2(outerU*.66,below*3.24));
        vec2 orbitGate=smoothstep(vec2(.0),vec2(.115,.16),min(orbitUv,1.-orbitUv));
        float orbitMix=orbitGate.x*orbitGate.y*orbitReady*smoothstep(.107,.136,rogueBind.z)
          *(1.-smoothstep(.69,1.43,socketRadius));
        vec2 orbitDx=dFdx(orbitUv),orbitDy=dFdy(orbitUv);
        // 从同侧颧部过渡到活动眼睑，保留外眼角原有的上挑线条。
        float lowerBand=smoothstep(.002,.052,below)*(1.-smoothstep(.23,.42,below))
          *(1.-smoothstep(1.01,1.58,abs(outerU)));
        vec2 cheekUv=vec2(centerUv.x+localUv.x*.56,centerUv.y+.335+.27*(below-.21));
        orbitMix=max(orbitMix,lowerBand*orbitReady*smoothstep(.121,.143,rogueBind.z));
        if(orbitMix>0.){
          vec3 orbitColor=textureGrad(orbitAtlas,orbitUv,orbitDx,orbitDy).rgb;
          if(lowerBand>0.){
            vec3 cheekColor=textureGrad(orbitAtlas,cheekUv,orbitDx,orbitDy).rgb;
            float shade=smoothstep(.045,.31,below+.05*outerU*outerU);
            orbitColor=mix(orbitColor,cheekColor*mix(vec3(.45,.32,.27),vec3(1.),shade),lowerBand);
          }
          diffuseColor.rgb=mix(diffuseColor.rgb,orbitColor*diffuse,orbitMix);
        }
      `))},t.material=s,()=>{t.material===s&&(t.material=a),l==null||l.dispose(),o==null||o.dispose(),b==null||b.dispose(),m==null||m.dispose(),i==null||i.dispose(),s.dispose()}}function ns(t){const e=t.material,a=e.clone();return a.customProgramCacheKey=()=>e.customProgramCacheKey()+"-resting-hide",a.onBeforeCompile=(s,r)=>{e.onBeforeCompile(s,r),s.vertexShader=`varying vec3 wristRest;
`+s.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      wristRest=position-vec3(.289,.038,-.231);
    `),s.fragmentShader=`varying vec3 wristRest;
`+s.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec3 direction=normalize(vec3(-.155,-.59,.799));
      float depth=dot(wristRest,direction);
      float across=dot(wristRest,normalize(vec3(1.,-.08,.13)));
      float leather=1.-smoothstep(.085,.091,depth);
      float grainFade=1.-smoothstep(.0007,.004,max(fwidth(depth),fwidth(across)));
      float pores=sin(across*713.+depth*112.)*sin(depth*375.);
      float wear=cos(depth*148.+2.*sin(across*68.));
      diffuseColor.rgb*=1.+leather*(.15*grainFade*pores+.12*wear);
    `)},t.material=a,()=>{t.material=e,a.dispose()}}function as(t){const e=t.material,a=e.clone();return a.customProgramCacheKey=()=>e.customProgramCacheKey()+"-riding-bracer",a.onBeforeCompile=(s,r)=>{e.onBeforeCompile(s,r),s.vertexShader=`varying vec2 guardUV;
`+s.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vec3 delta=position-vec3(-.244,-.045,-.172);
      vec3 axis=normalize(vec3(.49,-1.,.68));
      float along=dot(delta,axis);
      vec3 radial=delta-along*axis;
      vec3 tangent=normalize(cross(axis,vec3(0.,0.,1.)));
      guardUV=vec2(along,dot(radial,tangent));
      float rim=abs(along+.026)-.014;
      float leather=1.-smoothstep(.048,.078,rim);
      transformed+=radial*leather*(.079+.038*smoothstep(.034,.058,rim));
    `),s.fragmentShader=jt+`varying vec2 guardUV;
`+s.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      float rim=abs(guardUV.x+.026)-.014;
      float aa=max(fwidth(guardUV.x),.0004);
      float edge=1.-smoothstep(.062-aa,.062+aa,rim);
      float trim=1.-smoothstep(.001,.001+aa,abs(rim-.056));
      float thread=1.-smoothstep(.0006,.0006+aa,abs(rim-.049));
      float stitch=thread*step(.38,fract(guardUV.y*118.))*(1.-smoothstep(.001,.005,fwidth(guardUV.y)));
      float grain=sin(guardUV.y*713.)*sin(guardUV.x*375.+guardUV.y*112.);
      vec3 hide=vec3(.062,.023,.009)*(1.+.16*grain+.24*cos(guardUV.x*151.));
      hide+=vec3(.34,.159,.046)*(trim+.6*stitch);
      // 坐姿手臂的纵轴朝向手掌，反向换算至第一人称护腕的有效长度。
      vec4 riding=ridingTrim(vec2((.038-guardUV.x)*.54,guardUV.y*.73),hide);
      diffuseColor.rgb=mix(diffuseColor.rgb,riding.rgb,edge);
    `)},t.material=a,()=>{t.material=e,a.dispose()}}function rs(t){const e=[[[-170,90,-625],[-201,103,-512],[-206,110,-408],[-155,80,-372],[-104,62,-344]],[[-256,12,-641],[-286,25,-515],[-313,34,-408],[-291,36,-298],[-218,6,-248]],[[-305,-92,-642],[-355,-63,-485],[-384,-64,-350],[-390,-59,-231],[-330,-58,-108]],[[-343,-203,-648],[-376,-172,-490],[-411,-157,-362],[-450,-144,-218],[-452,-162,-97]],[[-330,-406,-636],[-362,-380,-497],[-405,-346,-369],[-448,-309,-245],[-468,-264,-130]]].map(o=>new de(o.map(([x,b,h])=>new Y(x,b,h).multiplyScalar(.001)))),a=[],s=[],r=[],f=64,p=40;for(let o=0;o<=f;o++){const x=o/f,b=new de(e.map(h=>h.getPoint(x)));for(let h=0;h<=p;h++){const m=h/p,g=b.getPoint(m),c=Math.sin(x*23+m*1.7);g.x-=m*(.014*c+.006*Math.sin(x*42-m)),a.push(g.x,g.y,g.z);const u=Math.min(f-o,p-h),v=(u===1?.29:u===2?.029:.061)*(1+.22*c+.08*Math.sin(71*x+42*m));s.push(v,v*.49,v*.16);const k=o*(p+1)+h;o&&h&&r.push(k-p-2,k-1,k,k-p-2,k,k-p-1)}}const d=new ie;d.setAttribute("position",new G(a,3)),d.setAttribute("color",new G(s,3)),d.setIndex(r),d.computeVertexNormals();const i=new Q({vertexColors:!0,roughness:.83,side:be});i.onBeforeCompile=o=>{o.vertexShader=`varying vec3 coatPanel;
`+o.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
coatPanel=position;`),o.fragmentShader=It+`varying vec3 coatPanel;
`+o.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float trim=smoothstep(.075,.24,diffuseColor.r);
      float flower=rogueBrocade(coatPanel.zy+coatPanel.x*vec2(.31,.22));
      vec3 fabric=gl_FrontFacing?vec3(.103,.012,.007):vec3(.081,.057,.023);
      diffuseColor.rgb=mix(fabric*(.7+diffuseColor.r*4.)+flower*vec3(.052,.022,.008),vec3(.35,.161,.043),trim);
    `)};const l=new J(d,i);l.name="Rogue riding coat";const n=t.skeleton.bones[0];return l.matrixAutoUpdate=!1,l.matrix.multiplyMatrices(t.skeleton.boneInverses[0],t.bindMatrix),n.add(l),()=>{l.removeFromParent(),d.dispose(),i.dispose()}}function is(t){const e=t.material,a=e.clone();return a.roughness=.78,a.customProgramCacheKey=()=>e.customProgramCacheKey()+"-bent-leather",a.onBeforeCompile=(s,r)=>{e.onBeforeCompile(s,r),s.vertexShader=`varying vec3 kneeRest;
`+s.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      kneeRest=position;
      float kneeCap=smoothstep(-.086,.04,position.z);
      float pleat=sin(position.z*102.+position.y*24.)*smoothstep(-.28,-.14,position.z)*(1.-kneeCap);
      transformed.z-=.024*kneeCap*smoothstep(-.22,-.103,position.y);
      // 从膝盖缓慢过渡到坐姿大腿，外侧裤片伸入外套下摆，遮住原袖口拆下后的缺口。
      float lap=(1.-smoothstep(-.31,-.11,position.z))*smoothstep(-.24,-.08,position.y);
      // 从膝前向下包覆胫骨，逐渐收细，保留裤缝在原来的高度。
      float cuff=(1.-smoothstep(-.332,-.219,position.y))*smoothstep(-.294,-.132,position.z);
      transformed.y+=.077*lap-.083*cuff;
      transformed.x=mix(transformed.x,-.296,.21*cuff);
      transformed.z-=.065*cuff;
      transformed.z-=.155*lap;
      transformed.x+=.004*pleat-.021*lap;
    `),s.fragmentShader=`varying vec3 kneeRest;
`+s.fragmentShader.replace("#include <map_fragment>",`
      #include <map_fragment>
      vec3 k=kneeRest;
      float path=k.y+.192+.13*k.z-.21*(k.x+.32);
      float welt=1.-smoothstep(.005,.009,abs(path));
      float stitches=1.-smoothstep(.0008,.0024,abs(abs(path)-.004));
      float along=(k.z-.52*k.x)*67.;
      stitches*=1.-smoothstep(.19,.37,abs(fract(along)-.5));
      stitches*=1.-smoothstep(.18,.48,fwidth(along));
      float grain=sin(615.*k.x+137.*k.z)*sin(528.*k.y-347.*k.z);
      float worn=smoothstep(-.13,.038,k.z)*smoothstep(-.29,-.14,k.y);
      float crease=sin(k.z*102.+k.y*24.)*(1.-smoothstep(-.16,-.034,k.z));
      float gathered=sin(107.*k.y+36.*k.z+1.7*sin(57.*k.x));
      vec3 hide=vec3(.055,.020,.010)*(1.+.26*crease+.24*worn+.078*grain+.075*gathered);
      diffuseColor.rgb=mix(hide,vec3(.037,.014,.007)+stitches*vec3(.12,.066,.025),welt);
    `)},t.material=a,()=>{t.material=e,a.dispose()}}function ls(t,e){const a=t.getObjectByName(e?"SeatedHeadPivot":"head"),s=[],r=[];t.traverse(f=>{const p=f;e&&p.isSkinnedMesh&&p.material.name==="Rogue resting palm"&&s.push(ns(p)),e&&p.isSkinnedMesh&&p.material.name==="Rogue skin and nails"&&s.push(as(p)),e&&p.isSkinnedMesh&&p.material.name==="Rogue stitched leather"&&s.push(is(p),rs(p)),p.isSkinnedMesh&&!Array.isArray(p.material)&&["rogue-reference-surface","rogue-reference-detail"].includes(p.material.name)&&r.push(p)});for(const f of r){if(f.material.name===(e?"rogue-reference-surface":"rogue-reference-detail")&&s.push(Ho(f,e)),f.material.name===(e?"rogue-reference-surface":"rogue-reference-detail")&&s.push(No(f,e)),a&&f.material.name===(e?"rogue-reference-detail":"rogue-reference-surface")){s.push(Io(f,e,t)),s.push(Oo(f,e));const p=Qo(f,e);p&&s.push(p)}s.push(ss(f,e))}if(a){const f=a.scale.clone(),p=a.position.y;a.scale.multiplyScalar(.895),a.position.y+=.018,s.push(()=>{a.scale.copy(f),a.position.y=p})}return()=>{for(const f of s.reverse())f()}}function cs(t){const e=[],a=[],s=[],r=[],f=[],p=[[.001,.727,0,.009],[.059,.729,0,.009],[.084,.744,.004,.011],[.105,.75,.012,.013],[.126,.754,.023,.014],[.14,.757,.032,.022],[.143,.758,.034,.045],[.144,.76,.034,.083],[.143,.762,.034,.065],[.14,.763,.032,.027],[.127,.761,.023,.025],[.104,.759,.011,.023],[.083,.759,.003,.019],[.075,.762,0,.016],[.074,.766,0,.012],[.075,.767,0,.088],[.075,.769,0,.081],[.073,.77,0,.011],[.071,.78,0,.009],[.07,.785,0,.017],[.07,.787,0,.046],[.069,.788,0,.014],[.066,.801,0,.024],[.063,.828,0,.026],[.064,.85,0,.024],[.067,.871,0,.026],[.071,.89,0,.03],[.072,.894,0,.048],[.071,.897,0,.06],[.068,.899,0,.035],[.062,.898,0,.021],[.055,.896,0,.019],[.001,.895,0,.018]];for(const[o,[x,b,h,m]]of p.entries()){const g=F.smoothstep(b,.76,.9);for(let c=0;c<t;c++){const u=c*2*Math.PI/t,v=Math.sin(u),k=Math.cos(u),w=9e-4*Math.sin(15*u+1.7)+55e-5*Math.cos(27*u),y=F.smoothstep(b,.765,.808),C=x*(1-.105*y)+w*(o>=26||o===7?1:.2),M=Math.max(0,b-.77)*.16,z=v*C,L=k*C*(1.19-.13*g),B=F.smoothstep(L,.077,.172),P=.007*F.smoothstep(L,.083,.14);e.push(-.041+z+.006*g,b+M+P-.151*L+B*.033+h*v*v-.028*z+.002*Math.sin(3*u)*g*x/.07,.104+L+.029*g-B*.024);const S=o===15||o===16||o===20,X=m*(1+.07*Math.sin(7*u+b*93)+.045*Math.cos(13*u-b*49));a.push(X*(S?1.45:.94),X*(S?.84:1),X*(S?.32:1.21));const A=F.clamp((b-.788)/.109,0,1),R=o<14||o>=29,V=x/(o<14?.144:.068),D=R?128+31*v*V:124+6*A+Math.sin(u)*(34+6*A),U=R?66+41*k*V:o<21?141-(b-.766)*710:116-A*107,_=o<6||o>=9&&o<14||o>=29,T=o===6||o===8||o===28;if(f.push(_?1:T?.48:0),r.push(.325+.35*D/288,1-.25*U/382),o){const j=o*t+c,E=o*t+(c+1)%t;s.push(j-t,E-t,j,E-t,E,j)}}}const d=e.length/3-t;for(let o=1;o<t-1;o++)s.push(0,o+1,o,d,d+o,d+o+1);const i=new ie;i.setAttribute("position",new G(e,3)),i.setAttribute("color",new G(a,3)),i.setAttribute("feltWeight",new G(f,1)),i.setAttribute("uv",new G(r,2)),i.setIndex(s),i.computeVertexNormals();const l=new je().load(we("chars/raven.png"));l.colorSpace=st;const n=new Q({vertexColors:!0,roughness:.8});return n.onBeforeCompile=o=>{o.uniforms.feltSample={value:l},o.fragmentShader=o.fragmentShader.replace("#include <color_fragment>",`
   #include <color_fragment>
   vec3 sampleColor=texture2D(feltSample,hatUv).rgb;
   vec3 patina=clamp(sampleColor/vec3(.032,.03,.032),vec3(.28),vec3(3.8));
   diffuseColor.rgb*=mix(vec3(1.),patina,.76);
   vec3 q=hatLocal*480.;
   float detail=1.-smoothstep(.45,2.4,length(fwidth(q)));
   float fuzz=fract(sin(dot(floor(q),vec3(12.98,78.23,53.17)))*43758.54)-.5;
   diffuseColor.rgb*=1.+detail*.36*fuzz;
  `),o.fragmentShader=o.fragmentShader.replace("#include <roughnessmap_fragment>",`
   #include <roughnessmap_fragment>
   roughnessFactor=mix(roughnessFactor,.97,matteFelt);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.56,.64),matteFelt);
  `).replace("#include <lights_physical_fragment>",`
   #include <lights_physical_fragment>
   // 直接光和环境光各自读取一份镜面颜色，掠射角也需约束。
   float feltReflection=1.-.91*matteFelt;
   material.specularColor*=feltReflection;
   material.specularColorBlended*=feltReflection;
   material.specularF90*=feltReflection;
  `).replace("#include <lights_fragment_end>",`
   #include <lights_fragment_end>
   // 按帽子自身的法线区分底面，桌面暖色反光由外向内衰减，随原画毡纹变化。
   float radial=length(vec2(hatLocal.x+.041,(hatLocal.z-.104)/1.19));
   float underside=underFelt*matteFelt*smoothstep(.036,.116,radial);
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.34,1.02,.83)*underside;
  `),o.fragmentShader=`varying float matteFelt,underFelt; uniform sampler2D feltSample; varying vec2 hatUv; varying vec3 hatLocal;
`+o.fragmentShader,o.vertexShader=`attribute float feltWeight; varying float matteFelt,underFelt; varying vec2 hatUv; varying vec3 hatLocal;
`+o.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
underFelt=smoothstep(.1,.74,-normal.y);hatLocal=position;hatUv=uv;matteFelt=feltWeight;`)},n.addEventListener("dispose",()=>l.dispose()),new J(i,n)}function fs(t,e){const a=t.skeleton.bones.findIndex(h=>h.name==="head"),s=t.geometry,r=s.index;if(a<0||!r)return;const f=s.attributes.position,p=[];for(let h=0;h<r.count;h+=3){const m=r.getX(h),g=r.getX(h+1),c=r.getX(h+2);f.getY(m)+f.getY(g)+f.getY(c)+.19*(f.getZ(m)+f.getZ(g)+f.getZ(c))<3*.768&&p.push(m,g,c)}const d=s.clone();d.setIndex(p);const i=d.attributes.position;for(let h=0;h<f.count;h++){const m=f.getX(h)+.0408,g=f.getY(h),c=f.getZ(h);if(c<=.145||g>=.715||g<.576||Math.abs(m)>.061)continue;const u=(1-F.smoothstep(g,.696,.715))*(1-F.smoothstep(Math.abs(m),.043,.061)),v=.145+.011*Math.tanh((c-.145)/.011),k=F.smoothstep(c,.174,.295);i.setXYZ(h,m*(1-.72*k*u)-.0408,F.lerp(g,.669,u*k),F.lerp(c,v,u))}const l=d.attributes.normal,n=l.clone();d.computeVertexNormals();const o=new Y,x=new Y;for(let h=0;h<f.count;h++){const m=F.smoothstep(f.getZ(h),.134,.158)*(1-F.smoothstep(Math.abs(f.getX(h)+.0408),.061,.078))*(1-F.smoothstep(f.getY(h),.699,.715))*F.smoothstep(f.getY(h),.576,.608);o.fromBufferAttribute(n,h).lerp(x.fromBufferAttribute(l,h),m).normalize(),l.setXYZ(h,o.x,o.y,o.z)}He(d,(h,m,g)=>Math.abs(h+.041)>.105?0:F.smoothstep(g,.08,.12)*F.smoothstep(m,.625,.665)*(1-F.smoothstep(m,.727,.755))),He(d,(h,m,g)=>{const c=Math.abs(h+.041);if(m<.19||m>.578||c>.36||g<-.19)return 0;const u=F.smoothstep;return .91*u(m,.19,.29)*(1-u(m,.54,.578))*(1-u(c,.285,.36))*u(g,-.19,-.09)},!0),t.geometry=d;const b=cs(e?48:96);return b.name="Raven curved felt hat",b.matrixAutoUpdate=!1,b.matrix.multiplyMatrices(t.skeleton.boneInverses[a],t.bindMatrix),t.skeleton.bones[a].add(b),()=>{b.removeFromParent(),b.geometry.dispose(),b.material.dispose(),t.geometry=s,d.dispose()}}function hs(t){var y,C;const e=t.geometry.attributes,a=t.skeleton.bones.findIndex(M=>M.name==="head"),s=new Map,r=(((C=(y=t.material.map)==null?void 0:y.image)==null?void 0:C.width)??2048)<=768,f=r?.012:.011,p=r?4:6;for(let M=0;M<e.position.count;M++){const z=e.position.getX(M)+.041,L=e.position.getY(M),B=e.position.getZ(M);if(L<.578||L>.705||B>.157||Math.abs(z)<.042&&B>.075)continue;const P=L>.605&&L<.657&&Math.abs(z)>.044&&B>.085;if(e.skinIndex.getX(M)!==a||e.skinWeight.getX(M)<(P?.52:.74)||z*e.normal.getX(M)+(B-.063)*e.normal.getZ(M)<(P?.016:.036))continue;const X=Math.atan2(z,B-.063),A=Math.floor((L-.578)/f),R=A+"-"+Math.round(X*.078/f+A%2*.5),V=s.get(R);(V===void 0||Math.hypot(z,B-.063)>Math.hypot(e.position.getX(V)+.041,e.position.getZ(V)-.063))&&s.set(R,M)}const d=[],i=[],l=[],n=[],o=[],x=[],b=r?[-1,0,1]:[-1,-.5,0,.5,1],h=new Y,m=new Y,g=new Y,c=new Y,u=new Y(0,-1,0);for(const M of s.values()){h.fromBufferAttribute(e.position,M),m.set(h.x+.041,0,h.z-.063).normalize(),g.crossVectors(u,m);const z=Math.sin(h.x*218+h.y*177+h.z*841),L=(.031+.009*z)*(h.y>.664?.82:1.12),B=F.smoothstep(h.y,.596,.624)*(1-F.smoothstep(h.y,.65,.68))*F.smoothstep(h.z,.078,.119),P=f*(.65+.09*z+.27*B),S=d.length/3;for(let A=0;A<=p;A++){const R=A/p,V=P*(.012+.988*Math.pow(Math.sin(Math.PI*(.19+R*.81)),.91)),D=r&&A===p;for(const[U,_]of b.entries()){if(D&&_!==0)continue;const T=A>1&&Math.sin(z*181+A*2.7+_*4)>.76?r?.76:.91:1;c.copy(h).addScaledVector(g,_*V*T+z*R*R*.005).addScaledVector(m,-.002+.011*R+.003*R*R-.0012*_*_).addScaledVector(u,L*R),c.z-=R*(.007+.007*R-.012*B),d.push(c.x,c.y,c.z),i.push((_+1)*.5,R);const j=(.7+.11*z+.17*R)*(1.16-.16*_*_);x.push(.009*j,.012*j,.017*j);for(let E=0;E<4;E++)n.push(e.skinIndex.getComponent(M,E)),o.push(e.skinWeight.getComponent(M,E));if(D){const E=d.length/3-1;l.push(E-3,E-2,E,E-2,E-1,E)}else if(A&&_!==-1){const E=S+A*b.length+U,q=E-b.length;l.push(q-1,q,E,q-1,E,E-1)}}}const X=r?2:4;for(let A=0;A<X;A++){const R=A%2?1:-1,V=.26+.39*A/X+.045*z,D=d.length/3;for(let U=0;U<(r?2:3);U++){const _=r?U:U*.5,T=V+_*(.39+.08*Math.sin(z*33+A)),j=R*P*(.48+.78*_-.33*_*_);for(const q of r&&U===1?[0]:[-1,1]){c.copy(h).addScaledVector(g,j+z*T*T*.005+q*(8e-4-77e-5*_)).addScaledVector(m,-.002+.011*T+.003*T*T+.002*_).addScaledVector(u,L*T),c.z-=T*(.007+.007*T-.012*B),d.push(c.x,c.y,c.z),i.push(.5+R*.38,T);const I=.8+.34*_+.15*z;x.push(.012*I,.017*I,.025*I);for(let W=0;W<4;W++)n.push(e.skinIndex.getComponent(M,W)),o.push(e.skinWeight.getComponent(M,W))}const E=D+U*2;U&&r?l.push(E-2,E-1,E):U&&l.push(E-2,E-1,E+1,E-2,E+1,E)}}}if(!l.length)return;const v=new ie;v.setAttribute("position",new G(d,3)),v.setAttribute("uv",new G(i,2)),v.setAttribute("color",new G(x,3)),v.setAttribute("skinIndex",new ue(n,4)),v.setAttribute("skinWeight",new G(o,4)),v.setIndex(l),v.computeVertexNormals();const k=new Q({vertexColors:!0,side:be,roughness:.78});k.onBeforeCompile=M=>{M.vertexShader=`varying vec2 quill;
`+M.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
quill=uv;`),M.fragmentShader=`varying vec2 quill;
`+M.fragmentShader.replace("#include <color_fragment>",`
    #include <color_fragment>
    float vane=abs(quill.x-.5)*2.;
    float flute=(quill.y-.19*vane)*19.;
    float visible=1.-smoothstep(.16,.52,fwidth(flute));
    diffuseColor.rgb*=1.+visible*(.24*sin(6.283*flute)+.45*(1.-smoothstep(.0,.085,vane)));
  `).replace("#include <opaque_fragment>",`
    // 羽片随视角从蓝灰过渡到微紫。根部被外层羽片遮住，反光集中在外露部分。
    float facing=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
    float grazing=1.-facing;
    float exposure=smoothstep(.08,.66,quill.y);
    vec3 sheen=mix(vec3(.014,.028,.044),vec3(.034,.023,.046),smoothstep(.38,.92,grazing));
    // 羽枝沿羽轴两侧分叉，远景逐渐合并为整片反光，避免转头时出现闪点。
    float rachis=(1.-smoothstep(.0,.15,vane))*(1.-smoothstep(.08,.46,fwidth(vane)));
    float relief=.63+.37*(1.-vane)+.22*visible*sin(6.283*flute)+.55*rachis;
    outgoingLight+=sheen*exposure*relief*(.15+.85*grazing*grazing);
    outgoingLight+=vec3(.004,.009,.014)*grazing*grazing*grazing;
    #include <opaque_fragment>
  `)};const w=new ge(v,k);return w.name="RavenCheekPlumage",w.bind(t.skeleton,t.bindMatrix),w.frustumCulled=!1,t.add(w),()=>{t.remove(w),v.dispose(),k.dispose()}}function ms(t,e){const a=e.geometry.attributes;if(!a.skinIndex||!a.skinWeight||!e.skeleton)return;const s=[],r=[],f=[],p=[],d=[],i=14,l=24;for(const b of[-1,1]){const h=s.length/3;for(let g=0;g<=i;g++){const c=g/i,u=F.smoothstep(c,.79,1);for(let v=0;v<l;v++){const k=2*Math.PI*v/l,w=Math.sin(k),y=Math.cos(k),C=Math.cos(w*7.4+.45*b+.7*c),M=.006+.041*c-.005*w*w*c,z=.581+.006*c+(.009+.012*c-.003*u)*w+.0015*b*c,L=.151-.016*c*c+.002*c+y*(.005+.01*c-.004*u+.0023*C);s.push(-.04+b*M,z,L);const B=(.72+.22*C+.12*u)*(.62+.38*y*y);r.push(.047*B,.022*B,.016*B);for(let X=0;X<4;X++)f.push(a.skinIndex.getComponent(0,X)),p.push(a.skinWeight.getComponent(0,X));if(g===0)continue;const P=h+(g-1)*l+v,S=h+(g-1)*l+(v+1)%l;b>0?d.push(P,P+l,S,S,P+l,S+l):d.push(P,S,P+l,S,S+l,P+l)}}const m=h+i*l;for(let g=1;g<l-1;g++)b>0?d.push(m,m+g+1,m+g):d.push(m,m+g,m+g+1)}const n=new ie;n.setAttribute("position",new G(s,3)),n.setAttribute("color",new G(r,3)),n.setAttribute("skinIndex",new ue(f,4)),n.setAttribute("skinWeight",new G(p,4)),n.setIndex(d),n.computeVertexNormals();const o=new Q({vertexColors:!0,roughness:.63}),x=new ge(n,o);return x.name="RavenCravatBow",x.bind(e.skeleton,e.bindMatrix),x.frustumCulled=!1,t.add(x),()=>{x.removeFromParent(),n.dispose(),o.dispose()}}function ps(t){var i,l;let e;if(t.traverse(n=>{n instanceof ge&&n.material.name==="Material_0"&&(e=n)}),!e)return;const a=e,s=a.material,r=s.clone();r.customProgramCacheKey=()=>s.customProgramCacheKey()+"-raven-tailoring-5",r.onBeforeCompile=(n,o)=>{s.onBeforeCompile(n,o),n.vertexShader=`varying vec3 ravenRest;
`+n.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
ravenRest=position;`),n.fragmentShader=`varying vec3 ravenRest;
`+n.fragmentShader.replace("#include <roughnessmap_fragment>",`
    #include <roughnessmap_fragment>
    // 旧贴图含固定的橙色眼球。把眶周还原为炭灰羽色，让独立角膜负责眼神和反光。
    vec2 orbit=ravenRest.x<-.041 ? ravenRest.xy-vec2(-.07967,.716) : ravenRest.xy-vec2(-.00208,.7119);
    float sockets=(1.-smoothstep(.68,1.14,length(orbit/vec2(.026,.017))))*smoothstep(.104,.14,ravenRest.z);
    float bakedGold=smoothstep(.004,.055,diffuseColor.r-diffuseColor.b);
    float featherValue=min(.036,dot(diffuseColor.rgb,vec3(.19,.66,.15))*.23);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.88,1.)*(.007+featherValue),sockets*bakedGold);
    // 收暗眼下至喙根处的浅色贴图碎片，绕开眼球、眉弓和领巾。
    float cheek=smoothstep(.600,.635,ravenRest.y)*(1.-smoothstep(.704,.715,ravenRest.y))
      *smoothstep(.025,.047,abs(ravenRest.x+.041))*smoothstep(.058,.094,ravenRest.z);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.010,.013,.019),.87*cheek);
    // 旧喙上方仍露出两块烘焙亮斑，按喙根曲面接回额羽，眼睑和独立上喙保持原材质。
    float browX=abs(ravenRest.x+.041);
    float bridgeDown=smoothstep(.139,.167,ravenRest.z)*(1.-smoothstep(.019,.032,browX))
      *smoothstep(.692,.708,ravenRest.y)*(1.-smoothstep(.726,.741,ravenRest.y));
    // 眉羽从喙根向太阳穴展开，顺着眼角的坡度排列。远处平滑衰减羽枝。
    float browLine=orbit.y-.28*orbit.x*sign(ravenRest.x+.041);
    float ridge=smoothstep(.002,.009,browLine)*(1.-smoothstep(.011,.026,browLine))
      *(1.-smoothstep(.015,.034,abs(orbit.x)))*smoothstep(.094,.136,ravenRest.z);
    vec2 quill=vec2(browX-.58*ravenRest.z,browLine+.084*ravenRest.z);
    float strand=quill.y*1770.+1.31*sin(282.*quill.x)+.84*sin(593.*quill.x+217.*ravenRest.x);
    float feather=sin(strand)*(1.-smoothstep(1.2,3.1,fwidth(strand)));
    float velvet=max(bridgeDown,ridge);
    vec3 downColor=vec3(.017,.019,.024)*(.82+.135*feather+.29*ridge);
    diffuseColor.rgb=mix(diffuseColor.rgb,downColor,velvet);
    roughnessFactor=mix(roughnessFactor,.86,velvet);
    // 眼下短羽沿喙根向颊侧后掠，交错的羽尖和羽枝按屏幕像素淡出。
    float alongFace=.716-ravenRest.y;
    float sweep=abs(ravenRest.x+.041)-.48*alongFace+.36*ravenRest.z;
    float vane=sweep*103.+.19*sin(alongFace*131.+sweep*78.);
    float row=alongFace*65.+.19*sin(vane*3.1);
    float lane=vane+.5*floor(row);
    float barb=fract(lane)-.5;
    float edge=fract(row)+1.25*barb*barb;
    float plumage=cheek*(1.-smoothstep(.16,.58,max(fwidth(vane),fwidth(row))));
    float tuft=(smoothstep(.42,.96,edge)-.52)*.42+.09*cos(6.283*lane);
    float shaft=sin(6.283*(vane*4.+row*.45))*(1.-smoothstep(.04,.125,fwidth(vane)));
    diffuseColor.rgb*=1.+plumage*(tuft+.14*shaft);
    roughnessFactor=mix(roughnessFactor,.69-.27*tuft,plumage);
    // 领巾从胸针向下散开。用绑定姿态追踪褶线，避免转头时纹理滑动。
    float drop=clamp((.575-ravenRest.y)/.16,0.,1.);
    float span=.025+.032*drop;
    float across=(ravenRest.x+.040)/span;
    float bib=smoothstep(.386,.409,ravenRest.y)*(1.-smoothstep(.581,.599,ravenRest.y))
      *smoothstep(.137+.026*drop,.156+.023*drop,ravenRest.z)*(1.-smoothstep(.86,1.12,abs(across)));
    float fold=across*10.6+.55*sin(5.*drop+across*3.)+.4*sin(across*6.);
    float crease=pow(.5-.5*cos(fold),3.);
    vec2 cravatYarn=vec2(across*26.,ravenRest.y*630.);
    vec2 clearThread=1.-smoothstep(vec2(.18),vec2(.53),fwidth(cravatYarn));
    float silk=dot(sin(cravatYarn*6.283)*clearThread,vec2(.044,.031));
    vec3 linen=vec3(.46,.39,.30)*(.91+.09*cos(fold)-.42*crease+silk);
    linen*=.64+.36*smoothstep(.0,.24,drop);
    // 原贴图烘焙的铜色斑点位于领结背后，用内领的暗色与新丝绒衔接。
    float collarX=abs(ravenRest.x+.04);
    float collar=smoothstep(.535,.565,ravenRest.y)*(1.-smoothstep(.636,.663,ravenRest.y))
      *(1.-smoothstep(.042,.061,collarX))*smoothstep(.096,.126,ravenRest.z);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.010,.013),.995*collar);
    diffuseColor.rgb=mix(diffuseColor.rgb,linen,.96*bib*(1.-smoothstep(.555,.579,ravenRest.y)));
    float felt=smoothstep(.735,.788,ravenRest.y);
    float wool=smoothstep(-.42,-.32,ravenRest.y)*(1.-smoothstep(.535,.588,ravenRest.y));
    float brass=smoothstep(.049,.19,diffuseColor.r-diffuseColor.b)*smoothstep(.008,.043,diffuseColor.g-diffuseColor.b);
    float darkFabric=1.-smoothstep(.06,.19,max(diffuseColor.r,diffuseColor.b));
    float coat=wool*darkFabric*(1.-brass);
    vec2 twill=vec2(ravenRest.x+.36*ravenRest.y,ravenRest.y+ravenRest.z*.5)*230.;
    float ravenWeave=sin(twill.x*6.283)*sin(twill.y*6.283)*(1.-smoothstep(.23,.49,max(fwidth(twill.x),fwidth(twill.y))));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.81,.91,1.17),coat+.6*felt);
    diffuseColor.rgb*=1.+.084*ravenWeave*(felt+coat);
    roughnessFactor=mix(roughnessFactor,.82,coat+.78*felt);
    roughnessFactor=mix(roughnessFactor,.35,brass*wool);
    // 以胸骨中线定位左右翻领。领尖向腰部收窄，缺口跟随原模型折返。
    float chestX=abs(ravenRest.x+.0408);
    float chestY=ravenRest.y;
    float rise=clamp((chestY-.30)/.24,0.,1.);
    float notch=1.-smoothstep(.0,.012,abs(chestY-.553));
    float outer=.061+.050*rise-.027*notch-.051*smoothstep(.566,.627,chestY);
    float inner=.049+.010*sin(rise*3.14);
    float margin=min(outer-chestX,chestX-inner);
    float front=smoothstep(.080,.126,ravenRest.z+.034*smoothstep(.52,.62,chestY));
    float panel=front*smoothstep(.294,.352,chestY)*(1.-smoothstep(.598,.629,chestY));
    float lapel=panel*smoothstep(-.004,.003,margin);
    // 肩袖用深蓝羊毛，避开袖口、金属扣、羽毛和领巾。
    float sleeve=smoothstep(.112,.161,chestX)*smoothstep(.223,.257,chestY);
    float shoulder=smoothstep(.046,.086,chestX)*smoothstep(.32,.43,chestY);
    float jacket=max(sleeve,shoulder)*(1.-smoothstep(.533,.603,chestY))*(1.-bib);
    float shade=clamp(dot(diffuseColor.rgb,vec3(.25,.55,.20))*6.,0.,1.);
    vec3 navy=vec3(.019,.022,.041)*(.69+.82*shade);
    diffuseColor.rgb=mix(diffuseColor.rgb,navy,jacket*.79*(1.-brass));
    // 缎面滚边使用像素覆盖率衰减，远景保留轮廓，隐藏过密针脚。
    float px=max(.0004,fwidth(margin));
    float piping=1.-smoothstep(.0008,.0016+px,abs(margin-.0026));
    float thread=1.-smoothstep(.0002,.0006+px,abs(margin-.0057));
    float stitch=.5+.5*sin(chestY*930.+chestX*217.);
    float detail=1.-smoothstep(.001,.004,px);
    vec3 satin=vec3(.048,.048,.065)*(.77+.60*shade);
    satin*=.78+.22*smoothstep(.0,.010,margin);
    satin+=vec3(.06,.055,.052)*piping*(.42+.58*detail);
    satin+=vec3(.093,.074,.051)*thread*stitch*detail;
    diffuseColor.rgb=mix(diffuseColor.rgb,satin,.94*lapel);
    roughnessFactor=mix(roughnessFactor,.74,jacket);
    roughnessFactor=mix(roughnessFactor,.48-.11*piping,lapel);
    roughnessFactor=mix(roughnessFactor,.61+.17*crease,bib);
  `).replace("#include <opaque_fragment>",`
    // 帽底的接触阴影沿原帽檐截面渐暗，避免额心三角面在顶光下露出亮边。
    float brimShadow=smoothstep(.748,.763,ravenRest.y+.19*ravenRest.z)
      *smoothstep(.12,.15,ravenRest.z)*(1.-smoothstep(.056,.091,abs(ravenRest.x+.041)));
    // 帽底压暗原有光照，保留眉羽和眼下短羽从侧面接到的环境反射。
    outgoingLight*=1.-.985*brimShadow;
    float browGrazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    outgoingLight+=downColor*(.25+.36*browGrazing)*velvet;
    outgoingLight+=vec3(.006,.008,.012)*cheek*(.76+.42*tuft);
    #include <opaque_fragment>
  `)},a.material=r;const f=[];t.traverse(n=>{if(!(n instanceof J)||!(n.material instanceof Q))return;const o=n.material;if(!["cravat_setting","cravat_stone"].includes(o.name))return;const x=o.name==="cravat_stone";if(!x&&n instanceof ge){const h=ms(a,n);h&&f.push(h)}const b=o.clone();b.color.set(x?3494759:11831630),b.roughness=x?.22:.36,b.metalness=x?.12:.63,x&&(b.onBeforeCompile=h=>{h.fragmentShader=h.fragmentShader.replace("#include <opaque_fragment>",`
     float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.);
     outgoingLight+=vec3(.046,.09,.12)*rim;
     #include <opaque_fragment>
   `)}),n.material=b,f.push(()=>{n.material=o,b.dispose()})});const p=fs(a,(((l=(i=s.map)==null?void 0:i.image)==null?void 0:l.width)??2048)<=768),d=hs(a);return()=>{f.forEach(n=>n()),d==null||d(),p==null||p(),a.material=s,r.dispose()}}const Gt={fox:{corners:[[-.063,.69,.374],[.066,.683,.375]],radius:[.052,.037,.061],travel:.01,brow:.0105},mage:{corners:[[-.021,.682,.11],[.022,.686,.111]],radius:[.021,.017,.022],travel:.003,brow:.0045},boar:{corners:[[-.056,.71,.236],[.058,.712,.225]],radius:[.046,.028,.049],travel:.008,brow:.008},cat:{corners:[[-.052,.485,.362],[.038,.485,.361]],radius:[.041,.037,.044],travel:.008,brow:.009},raven:{corners:[[-.073,.663,.133],[-.008,.663,.133]],radius:[.022,.027,.019],travel:.002,brow:.0025},rogue:{corners:[[-.026,.707,-.449],[.029,.707,-.451]],radius:[.023,.019,.032],travel:.0046,brow:.0058}},Zt={fox:".386,.018",rogue:".352,.018",mage:".305,.31",cat:".266,.078",boar:".225,.15",raven:".127,.01"},us=Ht(Zt.mage,Gt.mage.brow),Wt=`      transformed.y += .004 * (response - .65 * lipShape.y) * region(vec3(-.044,.776,.111),vec3(.044,.016,.038));
      // 眉头向鼻梁靠拢，笑意从胡须两侧的颊肉带起。
      float innerBrow = region(vec3(.001,.778,.109),vec3(.06,.019,.045));
      transformed.x -= position.x * .115 * innerBrow * strain;
      transformed.y -= .005 * innerBrow * strain;
`;function Ht(t,e){return`      // 眉头到眉峰的弧线有轻微内收，眼皮和眉弓各自独立。
      vec3 browCenter = socket + span*vec3(.025*sideSign,${t});
      float browArch = region(browCenter, span*vec3(.436,.216,.36));
      float inner = region(browCenter-vec3(.19*sideSign*span,0.,0.),span*vec3(.236,.17,.265));
      transformed.y += ${e} * (lift * browArch - .35*strain*inner);
      transformed.x -= .019 * span * inner * strain * sideSign;
`}function ds(t){const e=Gt[t],a=new fe,s=new fe,r=new fe,f=new fe,p=Math.random()*Math.PI*2,d=t==="rogue";let i=1/0,l=1/0,n=!0,o=0;const x=t==="fox";return{shader:e?`
    if (faceCoord.y > jawCenter.y - jawRadius.y && faceCoord.y < eyeA.y + span*.95) {
      float sideSign = socket.x==eyeA.x ? -1. : 1.;
      vec2 pick = sideSign < 0. ? vec2(1.,0.) : vec2(0.,1.);
      float lift = dot(pick,browLift);
      float pull = dot(pick,lipPull);
      float puff = dot(pick,cheekLift);
      ${Ht(Zt[t],e.brow)}
      // 在下眼缘之外隆起颊肉，避免挤穿眼球和单片眼镜。
      vec3 pad = socket + span*vec3(.04*sideSign,-.257,.024);
      float malar = region(pad,span*vec3(.355,.224,.42));
      transformed.yz += span * vec2(.025,.018) * malar * puff;
      // 局部抬升嘴角而下颌保持居中，发音时优先保留唇缝。
      vec3 commissure = sideSign<0. ? vec3(${e.corners[0].join(",")}) : vec3(${e.corners[1].join(",")});
      float smileMask = region(commissure,vec3(${e.radius.join(",")}));
      transformed += vec3(.35*sideSign,1.,-.22)*${e.travel}*smileMask*pull;
    }
  `:"",lids:f,uniforms:{browLift:{value:a},lipPull:{value:s},cheekLift:{value:r}},step(h,m,g,c,u,v,k,w,y,C=null){let M=0,z=0;if(d&&h>0){i+=h,l=C===null||C<.17?l+h:0,l>.085&&(n=!0),C!==null&&n&&C>.39&&i>.55&&(i=0,n=!1,o=.68+.32*C),C===null&&(o=0,n=!0,i=1/0);const S=F.smoothstep(i,0,.124),X=F.smoothstep(i,.18,.56);M=o*S*(1-X),z=o*F.smoothstep(i,.16,.38)*(1-F.smoothstep(i,.45,.8))}const L=Math.tanh(y*2.4),B=Math.sin(m*1.37+p),P=Math.sin(m*.81+p)*.5+.5;for(let S=0;S<2;S++){const X=S?1:-1,A=(1+X*(x?-.49:.36))*.67,R=u*(.54+.39*X*L),V=R+A*(.8*k+(d?.1:.32)*w)-v*.6+B*X*.046+M*(S?.68:.22)*(1-.67*v),D=(A*(k*.91+R*.41)+.052*P-.38*v+z*(S?.37:.09)*(1-v))*(1-.75*Math.min(1,w)),U=.68*k+.33*R+.24*w+.34*v+z*(S?.23:.08);a.setComponent(S,F.damp(a.getComponent(S),F.clamp(V,-.75,1),S?12:15,h)),r.setComponent(S,F.damp(r.getComponent(S),Math.min(1,U),9,h)),s.setComponent(S,F.damp(s.getComponent(S),F.clamp(D,-.6,1),S?11:9,h));const _=g+X*.105*g*(1-g);f.setComponent(S,F.clamp(Math.max(_,c+.058*r.getComponent(S)+.024*P*A),0,1))}}}}function gs(){return{articulation:{value:new Y},strandLift:{value:new fe},faceBeat:{value:new nt},expression:{value:new Y},lipShape:{value:new fe},eyeA:{value:new Y(-.0371,.7565,.0983)},eyeB:{value:new Y(.028,.7565,.107)}}}const vs=[[5,9732202,[-3,692,136,-16,695,142,-33,699,136,-45,696,129,-54,688,118,-56,671,114]],[6,12230529,[-5,688,133,-14,690,137,-30,693,138,-45,692,128,-55,681,119,-62,657,113]],[4,9204830,[-6,684,128,-25,689,133,-42,687,128,-50,675,118,-55,663,114]],[5,12032631,[0,691,135,12,693,136,25,701,125,40,710,122,52,706,122,64,692,115,69,670,114]],[6,13284244,[3,687,133,14,691,132,32,702,127,45,706,125,55,701,123,64,684,119,77,650,108]],[4,9729111,[9,685,126,25,696,124,40,702,122,52,697,121,59,680,119,60,664,111]],[10,9007706,[-38,677,109,-50,646,114,-57,617,124,-46,590,151,-29,565,154,-28,543,147,-22,512,143,-6,484,156]],[8,11506548,[-48,676,113,-68,644,111,-65,620,108,-53,596,125,-34,576,152,-36,549,157,-22,511,145,-1,481,154]],[9,13084550,[-22,668,123,-31,637,140,-39,611,147,-32,587,150,-22,571,150,-28,545,157,-15,515,158,0,483,160]],[8,11045226,[-13,661,126,-18,641,148,-34,618,149,-31,600,151,-15,579,148,-20,553,147,-6,520,165,2,486,166]],[11,14665638,[1,658,132,-5,635,150,-17,611,155,-15,593,153,0,569,154,-8,537,168,1,510,169,6,481,166]],[10,13677457,[9,662,123,16,642,141,6,615,152,2,600,148,14,572,159,7,543,170,12,515,171,9,483,169]],[9,11900535,[18,667,122,29,644,139,25,621,146,16,595,149,27,562,158,18,530,170,24,502,165,13,484,160]],[9,13349008,[38,683,113,44,656,133,41,616,145,34,592,149,43,561,154,28,524,152,30,510,149,15,484,155]],[8,9728851,[55,675,109,65,642,118,63,617,118,48,584,144,51,556,150,40,531,151,23,511,154,20,489,148]],[6,10058590,[-60,673,108,-77,646,109,-73,618,114,-59,590,120,-54,577,131,-49,555,128,-51,535,119]],[6,12294006,[68,671,104,78,642,110,75,619,112,63,602,125,64,575,120,51,552,139,44,533,128]],[7,13479820,[-4,443,150,-13,425,168,-25,403,177,-16,377,176,-13,363,171,-21,353,156]],[9,14468775,[6,446,154,2,425,172,-8,401,175,-3,377,172,-5,357,168,-14,344,152]],[7,12228210,[18,447,148,20,425,165,13,400,169,18,375,162,16,363,148]],[5,9005905,[-17,447,142,-22,425,161,-34,408,176,-32,388,179,-37,374,156]],[4,10190950,[-11,766,123,-26,773,128,-42,782,125,-57,787,117,-68,789,112,-75,788,106,-83,784,93,-89,779,70]],[4,12362116,[9,766,125,26,776,128,41,786,125,55,788,120,65,788,110,74,784,90,80,778,74]],[5,9401182,[-79,790,89,-85,768,97,-97,747,78,-115,730,68,-120,711,75,-114,690,83,-128,668,74,-152,663,49]],[6,11178360,[-91,761,77,-103,738,75,-127,722,61,-135,703,53,-126,682,59,-140,647,67,-157,638,44,-169,645,29]],[6,11374711,[83,783,82,91,754,91,105,735,84,123,711,73,119,684,66,122,665,59,141,651,42,154,657,30]],[5,8939857,[96,761,70,108,738,79,132,714,66,133,690,54,143,668,35,155,663,17]],[7,10193273,[-69,801,75,-75,786,88,-78,770,93,-88,754,90,-99,742,84,-115,740,72]],[5,12429449,[-75,797,81,-79,780,94,-84,759,96,-95,749,89,-104,739,81,-109,727,74]],[6,10718324,[72,798,76,77,784,85,82,767,96,88,749,94,101,735,87,112,732,77]],[4,11836547,[79,794,77,85,779,87,88,756,92,96,744,90,112,735,81,120,727,67]],[5,12559757,[-87,709,76,-100,676,97,-107,656,91,-127,637,81,-132,621,72,-128,607,68]],[5,11835514,[92,703,77,104,678,91,101,656,79,119,634,74,124,612,66]]];function xs(t,e){const a=e?[0,.16,.22,.29,.39,.52,.77,.87,.96,1]:[0,.03,.22,.31,.4,.54,.79,.86,.94,1],s=F.clamp((t-.48)*50,0,8.999);return F.lerp(a[Math.floor(s)],a[Math.ceil(s)],s%1)}function bs(t,e,a,s){const r=t.skeleton.bones.findIndex(y=>y.name==="head"),f=t.skeleton.bones.findIndex(y=>y.name===(e?"seatedSpine":"root"));if(r<0||f<0)return;const p=[],d=[],i=[],l=[],n=[],o=[],x=[],b=[],h=new Y(0,0,1),m=new Y,g=new Y,c=new Y,u=new Y;for(const[y,[C,M,z]]of vs.entries()){const L=[];for(let R=0;R<z.length;R+=3)L.push(new Y(z[R],z[R+1],z[R+2]).multiplyScalar(.001));const B=new de(L),P=new ve(M),S=new ve().setScalar((P.r*.213+P.g*.715+P.b*.072)*1.38);P.lerp(S,y<15?.68:.42);const X=y===21||y===22,A=a?16:26;for(let R=0;R<(X?a?14:29:a?4:9);R++){const V=R===0?4:1,D=y*1.66+R*2.39996,U=X&&R>2,_=R===0?0:Math.cos(D)*(X?.88:1.26),T=U?.04+.67*(R*.618034%1):0,j=U?Math.min(.98-T,.19+.11*(1+Math.sin(D))):1,E=C*.001*(R===0?.86:R<3?.15:.047);for(let q=0;q<=A;q++){const I=q/A,W=T+I*j;B.getPoint(W,m),B.getTangent(W,g),c.crossVectors(h,g).normalize();const Z=Math.pow(Math.sin(I*Math.PI),.52),H=E*(.03+.97*Z),O=C*.001*Z*(_+.17*Math.sin(D+I*12)),oe=(R===0?0:.0018)*Z-.008*(1-I)**3-.003*I**3;for(let ee=0;ee<=V;ee++){const se=ee*2/V-1,$=Math.sqrt(Math.max(0,1-se*se));u.copy(m).addScaledVector(c,O+se*H),U?(u.y+=.0035*(I-.38)*(1.4-W)+.0012*Math.sin(D)*Z,u.z+=.0018*Z-.002*(1-I)**3):u.z+=oe+$*H*.28;const te=i.length/3;i.push(u.x,u.y,u.z),p.push(y<6?W:-1),d.push(se*C+y*7.31,W,R===0?1:0);const ne=se*(R===0?.65:.11);l.push(c.x*ne,c.y*ne,Math.sqrt(1-ne*ne));const he=y>=21||y===15||y===16,K=(R===0?.57+.24*$:.71+.33*Math.sin(D))*(.81+.15*Math.cos(I*10+D))*(he?.76:y<6?.68:.8),ce=(R===0?.23+.37*$:.47)*Math.pow(Z,.74)*(he?.91:1);n.push(P.r*K,P.g*K,P.b*K,ce*(X?U?1.23:.74:1));const me=xs(u.y,e);if(x.push(me,1-me,0,0),o.push(r,f,0,0),q<A&&ee<V){const le=te+V+1;b.push(te,le,te+1,te+1,le,le+1)}}}}}const v=new ie;v.setIndex(b),v.setAttribute("position",new G(i,3)),v.setAttribute("fiberCoord",new G(d,3)),v.setAttribute("moustacheArc",new G(p,1)),v.setAttribute("normal",new G(l,3)),v.setAttribute("color",new G(n,4)),v.setAttribute("skinIndex",new ue(o,4)),v.setAttribute("skinWeight",new G(x,4));const k=new Q({transparent:!0,depthWrite:!1,vertexColors:!0,roughness:.91,side:be});k.forceSinglePass=!0,k.onBeforeCompile=y=>{Object.assign(y.uniforms,s),y.vertexShader=`
      attribute float moustacheArc;
      attribute vec3 fiberCoord;
      varying vec3 comb;
      uniform vec3 articulation,expression,eyeA,eyeB;
      uniform vec2 strandLift,lipShape;
      uniform vec4 faceBeat;
      vec3 faceCoord;
      // 绑定空间距离与面部蒙皮一致。
      float region(vec3 center,vec3 radius){
        vec3 d=(faceCoord-center)/radius;
        return 1.-smoothstep(.04,1.,dot(d,d));
      }
    `+y.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      comb=fiberCoord;
      if(position.y>.745 && position.y<.811){
        faceCoord=position;
        vec3 socket=position.x<.5*(eyeA.x+eyeB.x)?eyeA:eyeB;
        float span=max(.025,eyeB.x-eyeA.x);
        float sideSign=socket.x==eyeA.x?-1.:1.;
        float lift=sideSign<0.?strandLift.x:strandLift.y;
        float strain=expression.x;
        float response=faceBeat.y;
        ${us}
        ${Wt}
      }
      float nearLip=(1.-smoothstep(.011,.058,abs(position.x)))*smoothstep(.575,.649,position.y)*(1.-smoothstep(.676,.704,position.y));
      if(moustacheArc>=0.){
        // 唇边立即收圆，弧线中段使用已有的延迟重音，末端渐收回颊侧的锚点。
        float root=1.-smoothstep(.08,.7,moustacheArc);
        float swing=sin(3.14159*moustacheArc);
        float follow=lipShape.y*swing;
        transformed.x+=(.0014*sign(position.x)*follow-(position.x+.003)*lipShape.x*root*.72);
        transformed.y+=.22*articulation.x*root+.0023*follow;
        transformed.z+=.012*lipShape.x*root+.0011*follow;
      }else{
        // 颌下短须跟随下唇，束环以下不叠加口型。
        transformed.y-=.86*articulation.x*nearLip;
        transformed.z-=.17*articulation.x*nearLip;
      }
    `),y.fragmentShader=`varying vec3 comb;
`+y.fragmentShader.replace("#include <normal_fragment_begin>",`#include <normal_fragment_begin>
normal*=faceDirection;`).replace("#include <opaque_fragment>",`
      // 只在宽发片上绘制细丝，远景按实际像素覆盖率消退。
      float lineU=comb.x*.89+.16*sin(comb.y*14.+comb.x*.47);
      float resolved=comb.z*(1.-smoothstep(.15,.5,fwidth(lineU)));
      float filament=.63*sin(lineU*6.283)+.37*sin(lineU*4.14+comb.y*5.);
      float energy=dot(outgoingLight,vec3(.213,.715,.072));
      vec3 pearl=vec3(1.14,1.,.82)*(energy+.37*sqrt(max(0.,energy)));
      outgoingLight=mix(outgoingLight,pearl,.73)*(1.+.21*resolved*filament);
      #include <opaque_fragment>
    `)};const w=new ge(v,k);return w.name="MageCombedLocks",w.bind(t.skeleton,t.bindMatrix),w.frustumCulled=!1,t.add(w),()=>{w.removeFromParent(),v.dispose(),k.dispose()}}function ys(t,e){const a=t.skeleton.bones.findIndex(n=>n.name===(e?"seatedSpine":"root"));if(a<0)return;const s=.003,r=.455,f=.148,p=[new Vt(.032,.03,.021,28,1,!0).scale(1,1,1.02).translate(s,r,f)];for(const n of[-1,1])p.push(new pe(.0315+n*.001,.002,5,28).rotateX(Math.PI/2).translate(s,r+n*.0105,f));for(let n=-4;n<=4;n++){const o=n*.35;p.push(new _t(.0043).scale(1,1.45,.49).rotateY(o).translate(s+.0313*Math.sin(o),r,f+.0318*Math.cos(o)))}const d=xe(p.map(n=>n.index?n.toNonIndexed():n));for(const n of p)n.dispose();const i=new Q({color:11631159,roughness:.39,metalness:.63}),l=new J(d,i);return l.name="MageBeardClasp",l.matrixAutoUpdate=!1,l.matrix.multiplyMatrices(t.skeleton.boneInverses[a],t.bindMatrix),t.skeleton.bones[a].add(l),()=>{l.removeFromParent(),d.dispose(),i.dispose()}}function ws(t,e){const a=t.skeleton.bones.findIndex(c=>c.name==="head");if(a<0)return;const s=[];function r(c,u){const v=new ve(u),k=c.getAttribute("position").count,w=new Float32Array(k*3);for(let y=0;y<k;y++)v.toArray(w,y*3);c.setAttribute("color",new Oe(w,3)),s.push(c)}function f(c,u,v=!1){const k=new de(c.map(([w,y,C])=>new Y(w,y,C)),v);r(new Ue(k,c.length*(e?2:4),u,e?5:8,v),10974012)}const p=new We(1,1,12,8),d=p.getAttribute("position");for(let c=0;c<d.count;c++){const u=d.getX(c)+.5,v=d.getY(c)*2,k=4+48*u-3*u*v*v,w=879-6*u+12.7*v,y=121.4+6*Math.max(v,0)*(1-u)-11*u*u-.85*(w-878)-2.5*v*v-4*Math.pow(u,8);d.setXYZ(c,k,w,y)}p.computeVertexNormals();const i=new yo({color:3415826}),l=new J(p.scale(.001,.001,.001),i);r(new pe(2.25,.68,5,14).rotateX(-.69).translate(32,875.5,120.5),8867880),f([[8,891,112],[11,893,111],[30,890,108],[44,886,105],[47,882,111],[46,874,118],[44,865,124],[40,862,128],[10,865,133],[6,869,130]],2.15,!0),f([[7,877,124],[12,878,126],[26,876,125],[32,875.5,120]],1.55);const n=new Y(.49,.69,.54).normalize(),o=new Ie().setFromUnitVectors(new Y(0,0,1),n),x=e?20:36;function b(c,u){r(c.applyQuaternion(o).translate(73,863,106),u)}b(new Vt(17,16,10,x).rotateX(Math.PI/2).translate(0,0,-3),7225377),b(new pe(15,1.9,6,x).translate(0,0,2),12158792),b(new pe(11,.75,5,x).translate(0,0,2),10906162),b(new re(7,x,8).scale(1,1,.56).translate(0,0,2),13077314);for(let c=0;c<8;c++){const u=c*Math.PI/4;b(new _t(1.25).translate(12.9*Math.cos(u),12.9*Math.sin(u),2.25),15185259)}const h=xe(s.map(c=>c.index?c.toNonIndexed():c)).scale(.001,.001,.001);for(const c of s)c.dispose();const m=new Q({vertexColors:!0,metalness:.52,roughness:.55}),g=new J(h,m);return g.name="MageHatBronze",g.add(l),g.matrixAutoUpdate=!1,g.matrix.multiplyMatrices(t.skeleton.boneInverses[a],t.bindMatrix),t.skeleton.bones[a].add(g),()=>{g.removeFromParent(),h.dispose(),m.dispose(),p.dispose(),i.dispose()}}function ks(t,e,a){const s=t.material,r=s.clone();return r.customProgramCacheKey=()=>s.customProgramCacheKey()+"-mage-fabric-v4-"+Number(e),r.onBeforeCompile=(f,p)=>{s.onBeforeCompile(f,p);for(const[d,i]of Object.entries(a)){const l=d==="strandLift"?"browLift":d;f.uniforms[l]&&(i.value=f.uniforms[l].value)}f.vertexShader=`varying vec3 mageRest;
`+f.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      mageRest=position;
      // 左鬓残留的水平发尖与头皮连通，围绕发根渐进下弯，保留原 UV 和蒙皮。
      vec2 lockDelta=position.xy-vec2(-.106,.776);
      float tip=smoothstep(.001,.027,-lockDelta.x)*smoothstep(.048,.066,position.z)
        *(1.-smoothstep(.075,.09,position.z))*(1.-smoothstep(.014,.026,abs(lockDelta.y)))
        *(1.-smoothstep(.031,.045,-lockDelta.x));
      float bend=tip*.91;
      transformed.xy+=mat2(cos(bend),sin(bend),-sin(bend),cos(bend))*lockDelta-lockDelta;
      transformed.z-=.015*tip;`),f.fragmentShader=`varying vec3 mageRest;
`+f.fragmentShader.replace("#include <roughnessmap_fragment>",`
        #include <roughnessmap_fragment>
        float mageX=abs(mageRest.x), mageY=mageRest.y;
        float skinGate=(1.-smoothstep(.063,.1,mageX))*smoothstep(.674,.722,mageY)*
          (1.-smoothstep(.80,.856,mageY))*smoothstep(.07,.095,mageRest.z);
        // 原贴图的紫色照明烘进了帽冠和外衣。按色相与绑定位置筛选，避开脸、白须和铜扣。
        float garment=max(smoothstep(.812,.855,mageY),1.-smoothstep(.61,.71,mageY));
        float fabricViolet=(diffuseColor.b-diffuseColor.g)/max(.018,diffuseColor.b);
        float wool=garment*smoothstep(.02,.32,fabricViolet)*(1.-skinGate);
        // 保留皮革旧痕与织物明暗，磨亮处偏赤铜色，暗部保留冷棕色。
        float dye=dot(diffuseColor.rgb,vec3(.46,.32,.22));
        vec3 umber=mix(vec3(.86,.39,.29),vec3(1.02,.53,.31),smoothstep(.08,.46,dye));
        diffuseColor.rgb=mix(diffuseColor.rgb,umber*dye,wool);
        roughnessFactor=mix(roughnessFactor,.81,wool);
        float grayGate=smoothstep(.057,.18,diffuseColor.g)*(1.-smoothstep(.062,.115,mageX))*
          smoothstep(.067,.114,mageRest.z)*smoothstep(.34,.42,mageY)*(1.-smoothstep(.64,.693,mageY));
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.025,1.05,1.08),skinGate);
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.08,1.085,1.11),grayGate);
        roughnessFactor=mix(roughnessFactor,.82,skinGate);
        roughnessFactor=mix(roughnessFactor,.91,grayGate);
        ${e?"":`
        // 斜向经纬线仅在近景显示，按像素覆盖率过渡到原布纹。
        vec2 loom=mat2(.86,-.5,.5,.86)*(mageRest.xy+mageRest.z*vec2(.24,.35))*168.;
        vec2 pitch=fwidth(loom);
        float mageYarn=sin(6.283*loom.x)*sin(6.283*loom.y)*(1.-smoothstep(.16,.45,max(pitch.x,pitch.y)));
        diffuseColor.rgb*=1.+wool*mageYarn*.086;
        roughnessFactor=clamp(roughnessFactor+wool*mageYarn*.053,.04,1.);`}
      `).replace("#include <opaque_fragment>",`
        // 从绑定空间选取胡须和太阳穴，避开帽檐、衣领及嘴唇。仅压低偏紫的溢色，保留烛光明暗。
        float beardArea=(1.-smoothstep(.065,.106,mageX))*smoothstep(.075,.114,mageRest.z)*
          smoothstep(.34,.44,mageY)*(1.-smoothstep(.665,.708,mageY));
        float temple=smoothstep(.055,.086,mageX)*(1.-smoothstep(.126,.167,mageX))*
          smoothstep(.607,.666,mageY)*(1.-smoothstep(.8,.84,mageY))*smoothstep(-.078,.01,mageRest.z);
        float hairArea=max(beardArea,temple);
        float lightness=dot(outgoingLight,vec3(.213,.715,.072));
        float violet=smoothstep(.012,.18,outgoingLight.b-outgoingLight.g*.86);
        // 发光贴图也含紫色，按最终光色补偿，铜扣和暖色边线保留原照明。
        float plum=smoothstep(.015,.29,(outgoingLight.b-outgoingLight.g)/max(.012,outgoingLight.b));
        float leather=max(garment,smoothstep(.108,.15,mageX))*(1.-hairArea);
        outgoingLight=mix(outgoingLight,lightness*vec3(1.28,.58,.33),plum*leather);
        vec3 silverLight=lightness*vec3(1.19,.98,.82);
        // 背光侧的紫色亮度低，按色相而非绝对亮度识别，避免留下紫色边线。
        float violetCast=max(violet,plum);
        outgoingLight=mix(outgoingLight,silverLight,hairArea*(.36+.62*violetCast));
        // 帽檐下保留深眼窝，减少原贴图和烛光两次叠加的紫红，保留雀斑和皱纹。
        float faceArea=skinGate*(1.-temple);
        float reflected=clamp(.32*length(irradiance),.22,1.);
        float midtone=smoothstep(.004,.052,lightness)*(1.-smoothstep(.36,.81,lightness));
        vec3 skinHue=lightness*vec3(1.76,.83,.47);
        vec3 skin=mix(outgoingLight,skinHue,.26+.48*plum);
        skin+=sqrt(max(skin,vec3(0.)))*vec3(.44,.46,.32)*midtone*reflected;
        outgoingLight=mix(outgoingLight,skin,faceArea);
        outgoingLight+=diffuseColor.rgb*skinGate*vec3(.06,.073,.087);
        // 鼻翼至上髭根部的烘焙紫光穿过了肤色边界。以脸部坐标限制校色，避开帽檐与眼睑。
        float upperBeard=smoothstep(.635,.666,mageY)*(1.-smoothstep(.71,.747,mageY))
          *(1.-smoothstep(.071,.11,mageX))*smoothstep(.045,.087,mageRest.z);
        float spill=smoothstep(.0,.14,(outgoingLight.b-.66*outgoingLight.g)/(lightness+.022));
        // 保留原有细纹和明暗，让肤色逐渐过渡至浅色髭须。
        vec3 warmth=mix(vec3(1.23,.97,.76),vec3(1.86,.82,.44),smoothstep(.667,.702,mageY));
        outgoingLight=mix(outgoingLight,lightness*warmth,upperBeard*spill*.84);
        #include <opaque_fragment>
      `)},t.material=r,()=>{t.material===r&&(t.material=s),r.dispose()}}const Lt=new WeakMap;function Ms(t,e){const a=t.getAttribute("position"),s=t.index;if(!s)return;const r=F.smoothstep,f=t.getAttribute("normal"),p=Lt.get(e);if(p){for(let y=0;y<p.length;y+=7){const C=p[y];a.setXYZ(C,p[y+1],p[y+2],p[y+3]),f.setXYZ(C,p[y+4],p[y+5],p[y+6])}return}const d=new Map,i=[],l=[],n=new Int32Array(a.count).fill(-1);for(let y=0;y<a.count;y++){const C=a.getX(y),M=a.getY(y),z=a.getZ(y);if(M<.618||M>.973)continue;const L=Math.hypot(C,z),B=r(L,.144,.192)*r(M,.663,.759)*(1-r(M,.898,.96)),P=r(Math.abs(C),.073,.101)*(1-r(z,.06,.097))*r(M,.621,.682)*(1-r(M,.786,.846)),S=Math.max(B,P);if(S===0)continue;const X=(Math.round(M*1e5)*65536+Math.round(C*1e5))*65536+Math.round(z*1e5);let A=d.get(X);A===void 0&&(A=i.length,d.set(X,A),i.push(new Y(C,M,z)),l.push(S)),n[y]=A}const o=i.map(()=>new Y),x=new Uint32Array(i.length),b=[];for(let y=0;y<s.count;y+=3)for(let C=0;C<3;C++){const M=n[s.getX(y+C)],z=n[s.getX(y+(C+1)%3)];if(!(M<0||M===z)){if(z<0){l[M]=0;continue}b.push(M,z),x[M]++}}for(let y=0;y<13;y++){for(const C of o)C.set(0,0,0);for(let C=0;C<b.length;C+=2)o[b[C]].add(i[b[C+1]]);for(let C=0;C<i.length;C++){if(!x[C])continue;const M=o[C].multiplyScalar(1/x[C]).sub(i[C]),z=y<4?1:r(M.lengthSq(),9e-8,1e-6);i[C].addScaledVector(M.clampLength(0,.004),l[C]*.62*z)}}const h=new Y(.129,.732,.065),m=new Set,g=new Set,c=new Map;for(let y=0;y<b.length;y+=2){const C=b[y],M=b[y+1],z=i[C];z.x<.119||z.x>.135||z.y<.718||z.y>.763||z.z<.059||z.z>.074||(c.has(C)||c.set(C,[]),c.get(C).push(M),z.distanceToSquared(h)<9e-6&&m.add(C))}for(const y of m)for(const C of c.get(y)??[])c.has(C)?m.add(C):g.add(C);if(m.size>8&&m.size<110&&g.size>=3&&g.size<=15&&[...g].every(y=>i[y].y>=.763)){const y=new Y;for(const C of g)y.add(i[C]);y.divideScalar(g.size);for(const C of m)i[C].lerp(y,.955)}for(const y of i){if(y.x<.104||y.x>.13||y.y<.696||y.y>.766)continue;const C=.0065-(y.y-.72)*.206,M=1-r(Math.abs(y.z-C),.003,.008);y.x+=(.094-y.x)*M*r(y.x,.104,.109)*r(y.y,.696,.711)*(1-r(y.y,.741,.766))*(1-r(y.x,.117,.13))}for(let y=0;y<a.count;y++){const C=n[y];if(C<0)continue;const M=i[C];a.setXYZ(y,M.x,M.y,M.z)}const u=new Y,v=new Y,k=new Y;for(const y of o)y.set(0,0,0);for(let y=0;y<s.count;y+=3){const C=n[s.getX(y)],M=n[s.getX(y+1)],z=n[s.getX(y+2)];C<0||M<0||z<0||(u.subVectors(i[M],i[C]).cross(v.subVectors(i[z],i[C])),o[C].add(u),o[M].add(u),o[z].add(u))}const w=[];for(const y of o)y.normalize();for(let y=0;y<a.count;y++){const C=n[y];if(C<0||!l[C])continue;k.fromBufferAttribute(f,y);const M=o[C],z=r(k.dot(M),.05,.65);k.lerp(M,z*l[C]).normalize(),f.setXYZ(y,k.x,k.y,k.z),w.push(y,a.getX(y),a.getY(y),a.getZ(y),k.x,k.y,k.z)}Lt.set(e,new Float32Array(w))}function Cs(t){const e=t.geometry,a=e.index,s=e.getAttribute("position");if(!a||!s)return;const r=new Map,f=[0];function p(h){for(;f[h]!==h;)f[h]=f[f[h]],h=f[h];return h}function d(h){const m=s.getY(h);if(m<.638||m>.834)return 0;const g=s.getX(h),c=s.getZ(h);if(Math.abs(g)>.18||c<0||c>.156)return 0;const u=(Math.round(m*1e5)*65536+Math.round(g*1e5))*65536+Math.round(c*1e5),v=r.get(u);if(v!==void 0)return p(v);const k=f.length;return f.push(k),r.set(u,k),k}const i=new Uint32Array(a.count/3);for(let h=0;h<a.count;h+=3){const m=d(a.getX(h)),g=d(a.getX(h+1)),c=d(a.getX(h+2)),u=Math.min(m,g,c);f[m]=f[g]=f[c]=i[h/3]=u}const l=new Uint32Array(f.length);for(const h of i)l[p(h)]++;const n=a.array.filter((h,m)=>{const g=p(i[Math.floor(m/3)]);return!g||l[g]>450}),o=new ie;for(const[h,m]of Object.entries(e.attributes))o.setAttribute(h,m);o.setIndex(new Oe(n,1));const x=s.clone();o.setAttribute("position",x);const b=e.getAttribute("normal");if(b){let h=function(u,v,k){const w=F.clamp((u-v)/(k-v),0,1);return 6*w*(1-w)/(k-v)};const m=b.clone();o.setAttribute("normal",m);const g=new Y,c=F.smoothstep;for(let u=0;u<s.count;u++){const v=s.getX(u),k=s.getY(u),w=s.getZ(u);if(k<=.758||w<=.015)continue;const y=Math.hypot(v,w);if(y<=.145)continue;const C=c(y,.145,.234),M=c(w,.015,.153),z=c(k,.758,.79),L=.043*C*M*z;x.setY(u,k+L);const B=.043*h(y,.145,.234)*M*z/y,P=.043*C*M*h(k,.758,.79),S=.043*C*z*h(w,.015,.153)+B*w,X=b.getY(u)/(1+P);g.set(b.getX(u)-X*B*v,X,b.getZ(u)-X*S).normalize(),m.setXYZ(u,g.x,g.y,g.z)}Ms(o,e),He(o,(u,v,k)=>{const w=Math.abs(u);if(v<.39||v>.67||w<.083||w>.32||k<-.115)return 0;const y=F.smoothstep;return .82*y(w,.083,.13)*(1-y(w,.26,.32))*y(v,.39,.48)*(1-y(v,.59,.67))*y(k,-.115,-.03)},!0),He(o,(u,v,k)=>{if(v<.646||v>.854||k<.022||Math.abs(u)>.123)return 0;const w=F.smoothstep;return w(k,.022,.073)*w(v,.646,.694)*(1-w(v,.808,.854))*(1-w(Math.abs(u),.081,.123))})}return o.morphAttributes=e.morphAttributes,o.morphTargetsRelative=e.morphTargetsRelative,t.geometry=o,()=>{t.geometry=e;const h=o.getAttribute("normal");o.attributes={},o.morphAttributes={},o.setAttribute("position",x),h&&o.setAttribute("normal",h),o.dispose()}}function zs(t,e){const a=window.matchMedia("(pointer: coarse)").matches,s=[],r=[];t.traverse(f=>{const p=f;!p.isSkinnedMesh||Array.isArray(p.material)||(p.material.name==="mage-reference-detail"||p.material.name==="mage-reference-surface")&&r.push(p)});for(const f of r){const p=gs();if(s.push(ks(f,a,p)),f.material.name!=="mage-reference-detail")continue;const d=bs(f,e,a,p);if(!d)continue;s.push(d);const i=Cs(f);i&&s.push(i);const l=ws(f,a);l&&s.push(l);const n=ys(f,e);n&&s.push(n),t.traverse(o=>{var b;const x=o;if(o.name==="CostumeTufts"||((b=x.material)==null?void 0:b.name)==="mage reference hair tips"){const h=o.visible;o.visible=!1,s.push(()=>{o.visible=h})}})}return()=>{for(const f of s.reverse())f()}}function Ss(t){const e=t.geometry,a=e.index,{position:s,uv:r}=e.attributes;if(!a||!r)return;const f=new Float32Array(r.count*2);for(let i=0;i<a.count;i+=3){const l=a.getX(i),n=a.getX(i+1),o=a.getX(i+2);if(s.getY(l)<=.6&&s.getY(n)<=.6&&s.getY(o)<=.6)continue;const x=(r.getX(n)-r.getX(l))*(r.getY(o)-r.getY(l))-(r.getY(n)-r.getY(l))*(r.getX(o)-r.getX(l)),b=Math.sign(x);for(let h=0;h<3;h++){const m=h===0?l:h===1?n:o,g=h===0?n:h===1?o:l,c=r.getX(g)-r.getX(m),u=r.getY(g)-r.getY(m),v=Math.sqrt(c*c+u*u);if(v<1e-8)continue;const k=b/v;f[m*2]-=u*k,f[m*2+1]+=c*k,f[g*2]-=u*k,f[g*2+1]+=c*k}}const p=new ie,d=r.clone();for(let i=0;i<r.count;i++){const l=f[i*2],n=f[i*2+1],o=Math.sqrt(l*l+n*n);if(o<.001)continue;const b=.8*(F.smoothstep(s.getY(i),.6,.71)*F.smoothstep(s.getZ(i),-.28,-.18))/(2048*Math.max(.35,o));d.setXY(i,r.getX(i)+b*l,r.getY(i)+b*n)}p.setIndex(a);for(const[i,l]of Object.entries(e.attributes))p.setAttribute(i,i==="uv"?d:l);return p.morphAttributes=e.morphAttributes,p.morphTargetsRelative=e.morphTargetsRelative,p.groups=e.groups.slice(),p.setDrawRange(e.drawRange.start,e.drawRange.count),t.geometry=p,()=>{t.geometry=e,p.setIndex(null),p.morphAttributes={};for(const i of Object.keys(p.attributes))i!=="uv"&&p.deleteAttribute(i);p.dispose()}}function Ls(t){var c,u;const e=t.geometry,a=e.clone(),s=a.attributes,r=new Map,f=s.normal,p=new Float32Array(f.count*3),d=new Int32Array(f.count);for(let v=0;v<f.count;v++){const k=Math.round(s.position.getX(v)*8192),w=Math.round(s.position.getY(v)*8192),y=Math.round(s.position.getZ(v)*8192),C=k*32768*32768+w*32768+y;let M=r.get(C);M===void 0&&(r.set(C,v),M=v),d[v]=M,p[3*M]+=f.getX(v),p[3*M+1]+=f.getY(v),p[3*M+2]+=f.getZ(v)}const i=a.index,l=d.slice();function n(v){for(;v!==l[v];)l[v]=l[l[v]],v=l[v];return v}for(let v=0;v<i.count;v+=3){const k=n(i.getX(v));l[n(i.getX(v+1))]=k,l[n(i.getX(v+2))]=k}const o=new Map;for(let v=0;v<i.count;v+=3){const k=n(i.getX(v));o.set(k,(o.get(k)??0)+1)}let x=0;for(const[v,k]of o)k>(o.get(x)??0)&&(x=v);const b=[];for(let v=0;v<i.count;v+=3)n(i.getX(v))===x&&b.push(i.getX(v),i.getX(v+1),i.getX(v+2));b.length>i.count*.92&&a.setIndex(b);const h=s.uv;if(h){const v=new Map,k=[];for(let y=0;y<b.length;y+=3){const C=b[y];if(Math.abs(s.position.getX(C))>.105||Math.abs(s.position.getY(C)-.5)>.08||s.position.getZ(C)<.29)continue;const M=b.slice(y,y+3);k.push(M);for(let z=0;z<3;z++){const L=M[z],B=M[(z+1)%3];v.set(d[L]*f.count+d[B],[L,B])}}const w=(y,C)=>h.getX(y)===h.getX(C)&&h.getY(y)===h.getY(C);for(const y of k){const C=[];for(let M=0;M<3;M++){const z=y[M],L=d[z];if(Math.abs(s.position.getX(z))>.07||Math.abs(s.position.getY(z)-.5)>.04||s.position.getZ(z)<.33)break;const B=(c=v.get(L*f.count+d[y[(M+2)%3]]))==null?void 0:c[0],P=(u=v.get(d[y[(M+1)%3]]*f.count+L))==null?void 0:u[1];if(B===void 0||P===void 0||!w(B,P)||w(B,z))break;C.push(B)}C.length===3&&y.forEach((M,z)=>h.setXY(M,h.getX(C[z]),h.getY(C[z])))}}for(let v=0;v<f.count;v++){const k=s.position.getX(v),w=s.position.getY(v),y=s.position.getZ(v);if(w<.4||w>.565||Math.abs(k)<.095||y<.275)continue;const C=Math.max(.275,.423-.56*Math.abs(k)),M=F.smoothstep(y-C,0,.021)*F.smoothstep(Math.abs(k),.095,.148);M>0&&s.position.setXYZ(v,F.lerp(k,Math.sign(k)*.08,M),F.lerp(w,.513,M),F.lerp(y,.31,M))}const m=new Y,g=new Y;for(let v=0;v<f.count;v++){const k=d[v]*3;m.fromArray(p,k).normalize(),g.fromBufferAttribute(f,v),!(m.dot(g)<.48)&&(g.lerp(m,s.position.getY(v)>.38?.94:.67).normalize(),f.setXYZ(v,g.x,g.y,g.z))}return t.geometry=a,()=>{t.geometry=e,a.dispose()}}function vt(t,e,a,s){const r=new ge(e,a);return r.name=s,r.frustumCulled=!1,r.bind(t.skeleton,t.bindMatrix),t.add(r),()=>{t.remove(r),e.dispose(),a.dispose()}}function Rs(t){const{index:e,attributes:{position:a,normal:s,uv:r,skinIndex:f,skinWeight:p}}=t.geometry,d=t.skeleton.bones.findIndex(m=>m.name==="head");if(!e||d<0)return;const i=new Uint8Array(a.count);for(let m=0;m<a.count;m++){const g=a.getX(m);a.getY(m)>.951&&Math.abs(g)<.08&&a.getZ(m)<.041-6*g*g&&f.getX(m)===d&&p.getX(m)>.9999&&(i[m]=1)}const l=[],n=[],o=new ko;let x=0,b=0;for(let m=0;m<e.count;m+=3){const g=e.getX(m);if(!i[g])continue;const c=e.getX(m+1),u=e.getX(m+2);if(!i[c]||!i[u])continue;o.setFromAttributeAndIndices(a,g,c,u);const v=o.getArea();v<=0||(x+=v,l.push(m),n.push(x))}if(!x)return;const h=new Y;return function(g,c,u,v,k){for(;b<n.length-1&&n[b]<g*x;)b++;const w=l[b],y=e.getX(w),C=e.getX(w+1),M=e.getX(w+2),z=Math.sqrt((c+1)*.754877666%1),L=(c+1)*.569840296%1,B=1-z,P=z*(1-L),S=z*L;return u.fromBufferAttribute(a,y).multiplyScalar(B).addScaledVector(h.fromBufferAttribute(a,C),P).addScaledVector(h.fromBufferAttribute(a,M),S),v.fromBufferAttribute(s,y).multiplyScalar(B).addScaledVector(h.fromBufferAttribute(s,C),P).addScaledVector(h.fromBufferAttribute(s,M),S).normalize(),k.set(B*r.getX(y)+P*r.getX(C)+S*r.getX(M),B*r.getY(y)+P*r.getY(C)+S*r.getY(M)),y}}const Ot=`
  float creamPatch(vec3 p){
    float x=abs(p.x+.007),y=p.y;
    float fringe=.004*sin(328.*p.x+31.*y)+.003*sin(537.*p.x-85.*y);
    float blaze=1.-smoothstep(.019,.084,x+.022*sin(22.*y)+fringe);
    float pads=length(vec2((x-.086)/.152,(y-.531)/.078));
    float muzzle=1.-smoothstep(.62,1.24,pads+fringe*6.);
    float chin=(1.-smoothstep(.07,.172,x))*smoothstep(.393,.452,y)*(1.-smoothstep(.465,.51,y));
    float white=max(chin,max(muzzle,blaze*smoothstep(.495,.56,y)*(1.-smoothstep(.765,.817,y))));
    float eye=length(vec2((x-.139)/.082,(y-.632)/.056));
    float snout=length((p-vec3(-.007,.549,.365))*vec3(1.,1.34,.8));
    // 口裂、唇沟与鼻下中线保留原色，防止白毛覆盖闭口和说话时的阴影。
    float seam=abs(y-.508+.020*(sqrt(pow(x/.045,2.)+.012)-.062));
    float mouth=(1.-smoothstep(.001,.010,seam))*(1.-smoothstep(.038,.085,x));
    return white*(1.-.82*mouth)*smoothstep(.175,.266,p.z)*smoothstep(.85,1.2,eye)*smoothstep(.026,.047,snout);
  }
`;function Bs(t,e,a){const s=t.geometry.attributes,r=e&&t.geometry.index?new Uint8Array(s.position.count):null;if(r)for(const S of t.geometry.index.array)r[S]=1;const f=[[],[],[],[],[]];for(let S=0;S<s.position.count;S+=e?1:3){if(r&&!r[S])continue;const X=s.position.getY(S),A=Math.abs(s.position.getX(S)),R=s.position.getZ(S);e?X>.797&&A>.187&&R<.24?f[0].push(S):X>.451&&X<.579&&A>.093&&A<.269&&R>.225?f[1].push(S):X>.677&&X<.79&&A<.109&&R>.22?f[2].push(S):X>.455&&X<.497&&A<.12&&R>.212&&R<.334&&f[3].push(S):X>.962&&A<.08&&R<.015?f[0].push(S):X>.714&&X<.847&&A>.128&&A<.218&&R>-.01&&R<.103?f[4].push(S):X>.625&&X<.8&&A>.184&&A<.295&&R<.137?f[1].push(S):X>.865&&X<.985&&A>.172&&R<.003?f[2].push(S):X>.585&&X<.667&&A<.187&&R>.044&&f[3].push(S)}let p=e?153:975;function d(){return p=Math.imul(p,1664525)+1013904223|0,(p>>>0)/4294967296}const i=new Y,l=new Y,n=new Y,o=new Y,x=[],b=[],h=[],m=[],g=[],c=[],u=[],v=e?void 0:Rs(t),k=new fe;let w=0,y=0,C=0;const M=e?[790,700,180,170]:[870,1420,400,990,650],z=e?[.017,.013,.009,.011]:[.037,.024,.012,.018,.015];for(let S=0;S<f.length;S++){S===1&&(y=x.length/3),S===3&&(C=x.length/3),S===4&&(w=x.length/3);const X=f[S];if(!X.length)continue;const A=Math.round(M[S]*(a?.48:1));for(let R=0;R<A;R++){const V=(R+d())/A;let D;S===0&&v?D=v(V,R,i,l,k):(D=X[Math.floor(V*X.length)],i.fromBufferAttribute(s.position,D),l.fromBufferAttribute(s.normal,D).normalize(),k.set(s.uv.getX(D),s.uv.getY(D)));const U=Math.sign(i.x),_=(d()-.5)*.42,T=!e&&S===0,j=T?Math.sin(171*i.x+21*i.z+1.3*Math.sin(53*i.z)):0;T?n.set(.26+.22*j+.52*_,.38+.35*F.smoothstep(i.z,-.105,.01),-1):S===0&&n.set(.37*U+_,1,.11),S===1&&n.set(.87*U+_,e?-.21:-.53,-.43+_),S===2&&n.set(.46*U+_,.82,-.38),S===3&&n.set(.34*U+_,-.85,-.18),S===4&&n.set(.46*U+_,-.59+_,-.91),n.addScaledVector(l,(T?-.24:-.79)*n.dot(l)).normalize(),o.crossVectors(n,l).normalize();const E=z[S]*(.55+d()*.72)*(T?1.64+.19*j:1),q=E*(.032+.037*d())*(T?.67:1),I=x.length/3,W=(e?1:S===0?.61:S===4?1:.78)*(.67+.37*d());for(const Z of[0,.58,1])for(const H of[-1,1]){const O=E*Z,oe=E*(T?-.047+.76*Z-.54*Z*Z:-.053+.84*Z-.42*Z*Z),ee=T&&Z===0?.38:1,se=H*q*ee*(1-.99*Z)+_*E*Z*Z,$=T?E*Z*Z:0;x.push(i.x+n.x*O+l.x*oe+o.x*se+.16*$,i.y+n.y*O+l.y*oe+o.y*se-.21*$,i.z+n.z*O+l.z*oe+o.z*se-.3*$),h.push(l.x+o.x*.16*H,l.y+o.y*.16*H,l.z+o.z*.16*H),b.push(k.x,k.y);const te=W*(.86+.42*Z);u.push(te,te*(e?1:.95),te*(e?.98:.87));for(let ne=0;ne<4;ne++)g.push(s.skinIndex.getComponent(D,ne)),c.push(s.skinWeight.getComponent(D,ne))}for(const Z of[I,I+2])m.push(Z,Z+1,Z+2,Z+2,Z+1,Z+3)}}const L=new ie;if(L.setAttribute("position",new G(x,3)),L.setAttribute("normal",new G(h,3)),L.setAttribute("uv",new G(b,2)),L.setAttribute("color",new G(u,3)),L.setAttribute("skinIndex",new ue(g,4)),L.setAttribute("skinWeight",new G(c,4)),L.setIndex(m),!e){const S=new Int8Array(x.length/3).fill(1,w);S.fill(2,C,w);for(let X=0;X<y;X+=6)S.set([-3,-3,-2,-2,-1,-1],X);L.setAttribute("cheekBristle",new Oe(S,1))}const B=t.material,P=new Q({map:B.map,side:be,vertexColors:!0,roughness:.89});return P.customProgramCacheKey=()=>B.customProgramCacheKey()+"-guard-fur",P.onBeforeCompile=(S,X)=>{const A=S.fragmentShader;B.onBeforeCompile(S,X),S.fragmentShader=A.replace("#include <normal_fragment_begin>",`#include <normal_fragment_begin>
normal*=faceDirection;`).replace("#include <opaque_fragment>",`
        float litFuzz=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
        outgoingLight+=vec3(.056,.026,.011)*litFuzz+.10*diffuseColor.rgb;
        ${e?"":`
        // 硬鬃背光面采用柔和的高光压缩，防止双面薄片正对顶灯时变成白色。
        float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
        vec3 darkMane=outgoingLight*vec3(.75,.65,.59)/(1.+2.65*peak);
        darkMane*=.21+.79*smoothstep(-3.,-1.35,warmGuard);
        outgoingLight=mix(outgoingLight,darkMane,clamp(-warmGuard,0.,1.));`}
        #include <opaque_fragment>`),e?S.fragmentShader=Ot+`varying vec3 furRest;
`+S.fragmentShader.replace("#include <map_fragment>",`
        #include <map_fragment>
        float milk=creamPatch(furRest);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.58,.36),.38*milk);
      `):(S.vertexShader=`attribute float cheekBristle; varying float warmGuard;
`+S.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
warmGuard=cheekBristle;`),S.fragmentShader=`varying float warmGuard;
`+S.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
        // 保留原贴图的深浅，压低纹理岛亮边在鬃毛上复制出的白色条带。
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.235,.112,.063),max(0.,1.-abs(warmGuard-1.)));
        diffuseColor.rgb+=vec3(.054,.026,.013)*max(0.,warmGuard-1.);
        vec3 guardBase=vec3(.103,.047,.027)+.28*min(diffuseColor.rgb,vec3(.235,.138,.086));
        diffuseColor.rgb=mix(diffuseColor.rgb,guardBase,clamp(-warmGuard,0.,1.));`))},vt(t,L,P,e?"CatEarDown":"BoarGuardMane")}function As(t,e){const{position:a,skinIndex:s,skinWeight:r}=t.geometry.attributes,f=[[-.315,.232,.201],[-.25,.239,.22],[-.17,.259,.272],[-.09,.259,.306],[-.02,.251,.318],[.056,.278,.295],[.118,.292,.267],[.181,.268,.232],[.25,.228,.207],[.318,.21,.184]],p=new de(f.map(([u,v,k])=>new Y(u,v,k))),d=e?36:54,i=p.getPoints(d),l=t.geometry.index;if(!l)return()=>{};const n=i.map(()=>({z:-1/0,bones:[],weights:[]}));for(let u=0;u<l.count;u+=3){const v=l.getX(u),k=l.getX(u+1),w=l.getX(u+2),y=a.getX(v),C=a.getY(v);if(C<.13||C>.38||a.getZ(v)<.105)continue;const M=a.getX(k)-y,z=a.getY(k)-C,L=a.getX(w)-y,B=a.getY(w)-C,P=M*B-z*L;if(Math.abs(P)<1e-10)continue;const S=Math.min(y,y+M,y+L),X=Math.max(y,y+M,y+L);for(let A=0;A<=d;A++){const R=i[A],V=n[A];if(R.x<S||R.x>X)continue;const D=((R.x-y)*B-(R.y-C)*L)/P,U=((R.y-C)*M-(R.x-y)*z)/P;if(D<0||U<0||D+U>1)continue;const _=a.getZ(v)*(1-D-U)+a.getZ(k)*D+a.getZ(w)*U;if(_<=V.z||_<.1)continue;const T=new Map;for(const[q,I]of[[v,1-D-U],[k,D],[w,U]])for(let W=0;W<4;W++){const Z=s.getComponent(q,W);T.set(Z,(T.get(Z)??0)+I*r.getComponent(q,W))}const j=[...T].sort((q,I)=>I[1]-q[1]).slice(0,4),E=j.reduce((q,I)=>q+I[1],0);V.z=_,V.bones=j.map(q=>q[0]),V.weights=j.map(q=>q[1]/E)}}if(n.some(u=>!Number.isFinite(u.z)))return()=>{};for(let u=0;u<=d;u++)i[u].z=n[u].z+.005;const o=[],x=[],b=[],h=[],m=[];function g(u,v,k,w){const y=new ve(k),C=o.length/3,M=new de(u),z=u.length-1,L=M.computeFrenetFrames(z,!1),B=w===void 0?7:4;for(let P=0;P<=z;P++){const S=P/z,X=n[w??P],A=v*(w===void 0?1:1-.91*S*S);for(let R=0;R<B;R++){const V=2*Math.PI*R/B,D=u[P].clone().addScaledVector(L.normals[P],A*Math.cos(V)).addScaledVector(L.binormals[P],A*Math.sin(V));o.push(D.x,D.y,D.z);const U=.82+.18*Math.cos(2*V+6*S);x.push(y.r*U,y.g*U,y.b*U);for(let j=0;j<4;j++)b.push(X.bones[j]??0),h.push(X.weights[j]??0);if(P===0)continue;const _=C+P*B+R,T=C+P*B+(R+1)%B;m.push(_-B,T-B,_,_,T-B,T)}}}g(i,.006,7812382),g(i.map(u=>u.clone().add(new Y(0,.005,.003))),.0021,12679489);for(let u=1;u<d;u++){const v=i[u],k=Math.sin(u*8.19),w=.017+.012*(1+k);for(let y=0;y<(e?1:2);y++){const C=.008*Math.sin(u*3.8)+y*.006;g([v,v.clone().add(new Y(C*.3,-.009,.005)),v.clone().add(new Y(C,-w*.69,.009)),v.clone().add(new Y(C+.004*k,-w*(1-.18*y),.012))],y?.0017:.0036,y?14981968:u%3?11291173:7811613,u)}}const c=new ie;return c.setAttribute("position",new G(o,3)),c.setAttribute("color",new G(x,3)),c.setAttribute("skinIndex",new ue(b,4)),c.setAttribute("skinWeight",new G(h,4)),c.setIndex(m),c.computeVertexNormals(),vt(t,c,new Q({vertexColors:!0,roughness:.92,side:be}),"MiraShawlFringe")}function Fs(t,e,a){const s=[],r=[],f=[];function p(l,n,o){for(let x=0;x<l.attributes.position.count;x++)r.push(...n),f.push(...o);s.push(l)}if(e){const l=new Pt;l.moveTo(-.021,.058),l.bezierCurveTo(.055,.064,.064,-.051,-.021,-.057),l.bezierCurveTo(.015,-.021,.018,.018,-.021,.058);const n=new Ut(l,{depth:.005,bevelThickness:.0015,bevelSize:.0015,bevelSegments:2,curveSegments:14});p(n.translate(-.041,-.109,.45),[0,1,7,9],[.295,.247,.21,.248]);const o=[[-.184,-.018,.4003,.044,a?.3372:.2617,a?.6628:.7383,0,0],[-.11,-.055,.3883,.031,.329,.381,.033,.257],[.046,-.072,.4009,.026,.316,.29,.221,.173],[.164,-.07,.4109,.06,a?.3604:.2768,a?.3347:.2469,.3049,a?0:.1714]];for(const[x,b,h,m,...g]of o){const c=[0,1,7,x>.1?4:9],u=b>-.06?-.44:-.1;p(new pe(m,.0033,5,24).rotateX(u).translate(x,b,h+.014),c,g),x<.1&&(p(new re(m*.97,20,12).scale(1,1,.22).rotateX(u).translate(x,b,h+.011),c,g),p(new pe(m*.72,.0015,4,22).rotateX(u).translate(x,b,h+.018),c,g))}}else for(const[l,n,o]of[[-.259,.45,.1286],[.246,.444,.1308]]){const x=[1,0,0,0];p(new pe(.02,.0038,6,24).rotateX(-.45).translate(l,n,o+.005),x,x),p(new re(.009,12,8).scale(1,1,.68).translate(l,n,o+.009),x,x),p(new pe(.024,.004,6,24).scale(1,.69,1).rotateX(-.36).translate(l,n+.03,o-.006),x,x)}for(const l of s)l.index||l.setIndex(Array.from({length:l.attributes.position.count},(n,o)=>o));const d=xe(s);s.forEach(l=>l.dispose()),d.setAttribute("skinIndex",new ue(r,4)),d.setAttribute("skinWeight",new G(f,4));const i=new Q({color:e?12223041:9790010,roughness:.39,metalness:.57,emissive:2692100});return vt(t,d,i,e?"MiraBeltCharms":"ButcherApronStuds")}const it=new WeakMap;function fn(t,e){const a=it.get(t);a&&(a.value=e)}function Xs(t,e,a){const s=t.material,r=s.clone(),f={value:0},p=e?null:new je().load(we("chars/boar-orbit.webp"),()=>{f.value=1});p&&(p.colorSpace=st,p.flipY=!1),r.normalScale.multiplyScalar(e?.24:.52);const d=new Uint8Array(16384);let i=57931;for(let n=0;n<d.length;n++)i=Math.imul(i,1664525)+1013904223|0,d[n]=i>>>24;const l=new ct(d,128,128,ft);return l.wrapS=l.wrapT=ht,l.generateMipmaps=!0,l.minFilter=pt,l.magFilter=mt,l.needsUpdate=!0,r.customProgramCacheKey=()=>s.customProgramCacheKey()+"-fur-weave-"+Number(e),r.onBeforeCompile=(n,o)=>{s.onBeforeCompile(n,o),n.uniforms.hideDetail={value:l},p&&(n.uniforms.boarOrbit={value:p},n.uniforms.orbitReady=f,n.fragmentShader=`uniform sampler2D boarOrbit; uniform float orbitReady;
`+n.fragmentShader.replace("#include <map_fragment>",`
        #include <map_fragment>
        vec2 plane=vec2(furRest.x,furRest.y-.34*furRest.z);
        vec2 chart=(plane-vec2(-.16,.94))/vec2(.32,-.18);
        vec2 fade=smoothstep(vec2(.035,.06),vec2(.17,.24),min(chart,1.-chart));
        float coverage=fade.x*fade.y*orbitReady*smoothstep(.021,.065,furRest.z);
        vec2 dx=dFdx(chart),dy=dFdy(chart);
        if(coverage>0.)diffuseColor.rgb=mix(diffuseColor.rgb,textureGrad(boarOrbit,chart,dx,dy).rgb*diffuse,coverage);
      `)),n.vertexShader=`varying vec3 furRest;
`+n.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
furRest=position;`),a&&(n.uniforms.miraCurl=a,n.vertexShader=`uniform float miraCurl;
`+n.vertexShader.replace("#include <skinning_vertex>",`
        float toeWeight=smoothstep(.474,.531,position.x)*(1.-smoothstep(-.111,-.038,position.y));
        float toeArc=-miraCurl*toeWeight*(.38+.13*smoothstep(.138,.237,position.z));
        vec2 toeBase=vec2(.522,-.066);
        transformed.xy=toeBase+mat2(cos(toeArc),sin(toeArc),-sin(toeArc),cos(toeArc))*(transformed.xy-toeBase);
        #include <skinning_vertex>
      `)),n.fragmentShader=(e?Ot:"")+`varying vec3 furRest; uniform sampler2D hideDetail;
`+n.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
        vec3 hq=vec3(abs(furRest.x),furRest.yz);
        vec2 textileUV=furRest.xy+vec2(.49,.22)*furRest.z;
        vec2 furUV=vec2(hq.x+.45*hq.z+.52*hq.y,hq.y-.41*hq.z);
        float guard=texture2D(hideDetail,furUV*vec2(4.4,.52)).r-.5;
        float stitch=texture2D(hideDetail,textileUV*3.3).r-.5;
        `+(e?`
          float softPelt=smoothstep(.407,.497,hq.y)*(1.-smoothstep(.765,.83,hq.y))*
            (1.-smoothstep(.225,.315,hq.x))*smoothstep(.162,.269,hq.z);
          // 侧脸底图烘焙了旧的白须，按绑定坐标柔化高频亮线，独立须丝仍用原蒙皮。
          #ifdef USE_MAP
          float cheekFur=smoothstep(.115,.179,hq.x)*(1.-smoothstep(.244,.287,hq.x))*
            smoothstep(.426,.47,hq.y)*(1.-smoothstep(.528,.568,hq.y))*smoothstep(.079,.16,hq.z);
          vec2 du=dFdx(vMapUv),dv=dFdy(vMapUv);
          if(cheekFur>.001){
            vec3 coatMean=textureGrad(map,vMapUv,du*10.,dv*10.).rgb*diffuse;
            diffuseColor.rgb-=max(vec3(0.),diffuseColor.rgb-coatMean)*(.88*cheekFur);
          }
          #endif
          float hood=smoothstep(.348,.49,hq.y)*(1.-softPelt)*(1.-smoothstep(.818,.965,hq.y));
          float clothMask=max(hood,1.-smoothstep(.286,.414,hq.y));
          float nose=1.-smoothstep(.021,.045,length((furRest-vec3(-.007,.549,.365))*vec3(1.,1.37,.78)));
          diffuseColor.rgb*=1.+.25*guard*softPelt+.20*stitch*clothMask;
          // 鼻头保留原有的鼻孔深度，暖粉色只落在受光的鼻革上。
          float milk=creamPatch(furRest);
          float originalTone=dot(diffuseColor.rgb,vec3(.28,.58,.14));
          float hairTone=smoothstep(.013,.21,originalTone);
          vec3 cream=vec3(.86,.68,.46)*(.45+.55*hairTone+.18*guard);
          diffuseColor.rgb=mix(diffuseColor.rgb,cream,.57*milk*smoothstep(.006,.058,originalTone));
          // 兜帽的赭黄色保留旧布褶皱与耳侧遮光，避开耳内皮肤和眼窝。
          float canvas=smoothstep(.45,.74,hq.y)*(1.-smoothstep(.84,.92,hq.y))*
            smoothstep(.095,.205,hq.z)*smoothstep(.22,.30,hq.x+.93*max(0.,hq.y-.565));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.382,.081)*(.22+.78*hairTone+.13*stitch),canvas*.54);
          // 暖赭色披肩避开围裙和浅色袖口，沿用服装原有斜纹。
          float shawl=smoothstep(.215,.28,hq.y)*(1.-smoothstep(.363,.411,hq.y))
            *(1.-smoothstep(.26,.345,hq.x))*smoothstep(.124,.205,hq.z)
            *(1.-smoothstep(.44,.67,diffuseColor.g/max(.002,diffuseColor.r)));
          vec3 rust=vec3(.54,.155,.048)*(.32+.68*hairTone+.13*stitch);
          diffuseColor.rgb=mix(diffuseColor.rgb,rust,.51*shawl);
          // 以展开臂轴定位袖口，随抬腕弯曲，避开披肩、腰带和裙摆。
          float armRun=.60*hq.x-.80*hq.y;
          float sleeveArea=smoothstep(.262,.332,hq.x)*smoothstep(-.025,.056,hq.y)
            *(1.-smoothstep(.192,.243,hq.y))*(1.-smoothstep(.148,.177,armRun));
          vec3 linen=vec3(.72,.535,.351)*(.62+.38*hairTone+.18*stitch);
          diffuseColor.rgb=mix(diffuseColor.rgb,linen,.84*sleeveArea);
          // 酒红皮革包腕沿前臂斜绕，按屏幕像素足迹柔化边缘与两道压线。
          float cuffPixel=clamp(fwidth(armRun),.001,.012);
          float cuffDist=abs(armRun-.250);
          float cuffArea=smoothstep(.375,.435,hq.x)*(1.-smoothstep(.061-cuffPixel,.061+cuffPixel,cuffDist));
          float piping=1.-smoothstep(.001,.003+cuffPixel,abs(cuffDist-.050));
          vec3 cuffLeather=mix(vec3(.225,.066,.024)*(.66+.34*hairTone+.22*stitch),vec3(.63,.325,.109),piping*.83);
          // 皮条交叠处的窄暗缝与磨亮的折边随腕部旋转，远景滤去细缝。
          float overlap=armRun-.247+.18*(hq.z-.14);
          float foldFade=1.-smoothstep(.005,.021,cuffPixel);
          cuffLeather*=1.-.48*foldFade*(1.-smoothstep(.001,.006+cuffPixel,abs(overlap)));
          cuffLeather+=vec3(.083,.03,.008)*foldFade*(1.-smoothstep(.002,.008+cuffPixel,abs(overlap-.008)));
          diffuseColor.rgb=mix(diffuseColor.rgb,cuffLeather,.91*cuffArea);
          // 爪背的短毛从腕部深棕向趾尖的奶白过渡，保留趾缝遮光。
          float pawArea=smoothstep(.48,.53,hq.x)*smoothstep(.302,.317,armRun);
          float toeCream=smoothstep(.371,.446,armRun+.013*guard);
          vec3 pawFur=mix(vec3(.29,.113,.044),vec3(.83,.63,.42),toeCream);
          diffuseColor.rgb=mix(diffuseColor.rgb,pawFur*(.48+.52*hairTone+.28*guard),.79*pawArea);
          float noseLight=smoothstep(.025,.21,dot(diffuseColor.rgb,vec3(.30,.59,.11)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.49,.211,.156),nose*.34*noseLight);
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.10,1.05,.98),hood);
        `:`
          float nose=(1.-smoothstep(.075,.115,length((furRest-vec3(0.,.777,.260))*vec3(.86,1.2,.74))))*smoothstep(.169,.215,hq.z);
          float tusk=(1.-smoothstep(.031,.057,length((hq-vec3(.148,.774,.169))*vec3(1.,.61,.94))))*
            smoothstep(.082,.131,hq.z);
          float softPelt=smoothstep(.514,.629,hq.y)*(1.-nose)*(1.-tusk);
          float clothMask=1.-smoothstep(.39,.54,hq.y);
          float apron=clothMask*(1.-smoothstep(.25,.354,hq.x))*smoothstep(.06,.126,hq.z);
          diffuseColor.rgb*=1.+.34*guard*softPelt+.30*stitch*clothMask+.15*stitch*nose;
          // 原贴图把牙齿的亮边也烘进两侧颊毛。按绑定坐标重建这一小块底绒的方向与明暗。
          vec3 cheekUV=(hq-vec3(.156,.79,.049))/vec3(.066,.084,.076);
          float beardRoot=1.-smoothstep(.34,1.18,dot(cheekUV,cheekUV));
          float cheekGrain=texture2D(hideDetail,vec2(hq.y-.58*hq.z,hq.z)*vec2(5.4,.72)).r-.5;
          vec3 undercoat=vec3(.21,.089,.044)*(.93+.52*cheekGrain+.17*guard);
          diffuseColor.rgb=mix(diffuseColor.rgb,undercoat,.91*beardRoot);
          // 牙釉保留原有磨痕和裂纹，鼻盘降低红色饱和度，鼻孔仍由原贴图控制。
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.56,.36),.24*tusk);
          // 原贴图在鼻梁和鼻盘交界烘入锯齿亮带。沿弧形鼻背从短毛过渡到皮肤，避开两旁獠牙。
          float bridgeDepth=hq.z+.43*hq.x;
          // 鼻翼的接缝向后弯，沿横向加宽后沿，保留鼻翼底部的暗褶和獠牙根部。
          float wing=smoothstep(.056,.094,hq.x);
          float bridge=smoothstep(.187-.026*wing,.224-.016*wing,bridgeDepth)*(1.-smoothstep(.253,.288,bridgeDepth))
            *smoothstep(.794,.843,hq.y+.58*hq.x)*(1.-smoothstep(.099,.114,hq.x))*(1.-tusk);
          vec3 hide=mix(vec3(.24,.096,.062),vec3(.25,.113,.098),smoothstep(.207,.27,bridgeDepth));
          // 用鼻翼曲面位置恢复暗褶，避免从带锯齿的原图亮度反推遮罩。
          hide*=1.-.59*wing*(1.-smoothstep(.154,.211,hq.z));
          diffuseColor.rgb=mix(diffuseColor.rgb,hide*(1.+.12*stitch+.09*guard),bridge);
          // 两级鼻背截面交界处带有烘焙亮边，沿弧顶恢复短毛底色，保留鼻盘正面的皮肤纹理。
          float ridgeHeight=hq.y+.32*hq.x;
          float ridge=smoothstep(.797,.842,ridgeHeight)*(1.-smoothstep(.898,.922,ridgeHeight))
            *smoothstep(.113,.176,hq.z)*(1.-smoothstep(.079,.112,hq.x));
          vec3 nap=vec3(.226,.094,.051)*(1.+.17*guard+.12*stitch);
          diffuseColor.rgb=mix(diffuseColor.rgb,nap,.68*ridge);
          // 沿下颌弧线恢复被贴图暗影压黑的底绒，口缝与獠牙根部不染色。
          float jawCoat=smoothstep(.527,.604,hq.y)*(1.-smoothstep(.673,.704,hq.y))
            *smoothstep(.016,.108,hq.z)*(1.-smoothstep(.175,.227,hq.x))*(1.-tusk);
          diffuseColor.rgb+=vec3(.048,.024,.012)*jawCoat*(1.+.52*guard+.31*cheekGrain);
          float snoutLuma=dot(diffuseColor.rgb,vec3(.30,.59,.11));
          diffuseColor.rgb=mix(diffuseColor.rgb,snoutLuma*vec3(1.68,1.08,.88),nose*.61);
          // 近景鼻盘的凹孔和牙釉的纵纹随绑定表面运动。背光鼻孔不接受湿亮高光。
          float leather=nose*smoothstep(.008,.06,snoutLuma);
          // 从椭圆鼻盘中心展开，前端保持原比例，侧翼按深度逐渐展开，防止掠射角拉成长线。
          vec3 bulb=furRest-vec3(0.,.771,.224);
          vec2 poreUV=bulb.xy*vec2(2.12,2.28)/(.55+7.2*max(bulb.z,0.));
          // 投影在鼻翼翻折处接近一条线时淡掉凹孔，保留原皮纹。
          vec2 poreX=dFdx(poreUV),poreY=dFdy(poreUV);
          float coverageRatio=2.*abs(poreX.x*poreY.y-poreX.y*poreY.x)/max(1.e-10,dot(poreX,poreX)+dot(poreY,poreY));
          float pore=texture2D(hideDetail,poreUV).r;
          float pits=smoothstep(.25,.72,coverageRatio)*smoothstep(.52,.92,pore)*(1.-smoothstep(.34,.91,128.*length(fwidth(poreUV))));
          vec2 ivoryUV=vec2(hq.x+.54*hq.z-.21*hq.y,hq.y+.26*hq.z);
          float ivory=texture2D(hideDetail,ivoryUV*vec2(2.65,.39)).r-.5;
          float enamel=tusk*smoothstep(.038,.16,snoutLuma);
          diffuseColor.rgb*=1.-.25*pits*leather+.19*ivory*enamel;
          // 按肩扣和围裙顶边的绑定坐标走线，衣料随胸腹呼吸，远景淡出细针脚。
          float bibX=furRest.x+.006;
          float edgeDist=.441+.32*bibX*bibX-hq.y;
          float bib=apron*(1.-smoothstep(.204,.233,abs(bibX)))*smoothstep(.035,.09,hq.y);
          float strapX=abs(bibX)-(.253+.077*(hq.y-.46));
          float strap=smoothstep(.493,.523,hq.y)*(1.-smoothstep(.627,.690,hq.y))*
            (1.-smoothstep(.027,.041,abs(strapX)))*smoothstep(.014,.063,hq.z);
          vec2 seams=vec2(bibX,hq.y)*72.;
          vec2 scaleAA=1.-smoothstep(vec2(.18),vec2(.58),fwidth(seams));
          vec2 thread=1.-smoothstep(vec2(.23),vec2(.38),abs(fract(seams)-.5));
          float hem=bib*(1.-smoothstep(.001,.0036,abs(edgeDist-.009)));
          float border=strap*(1.-smoothstep(.001,.003,abs(abs(strapX)-.023)));
          float wax=hem*thread.x*scaleAA.x+border*thread.y*scaleAA.y;
          float grain=texture2D(hideDetail,textileUV*1.21).r-.5;
          // 针脚下方压痕与边缘反光分开处理，斜视时不保留一条发亮的虚线。
          float piping=bib*(1.-smoothstep(.001,.005,abs(edgeDist-.004)));
          float crease=bib*(1.-smoothstep(.001,.007,abs(edgeDist-.016)));
          diffuseColor.rgb*=1.+.36*grain*apron+.34*stitch*strap+.20*piping-.24*crease-.21*border;
          diffuseColor.rgb+=vec3(.119,.072,.032)*wax*(.79+.42*grain);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.079,.035)*(.7+stitch*.4),apron*.09);
        `)).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.86+.08*stitch,.68*clothMask);
        ${e?"":`roughnessFactor=mix(roughnessFactor,.59+.14*stitch,strap);
        roughnessFactor=mix(roughnessFactor,.71,clamp(wax,0.,1.));`}
        roughnessFactor=mix(roughnessFactor,.49,nose);
        ${e?"":`roughnessFactor=mix(roughnessFactor,.385+.19*pits,leather);
        // 鼻梁干燥，湿润反光集中在鼻盘前端。
        roughnessFactor=mix(roughnessFactor,.61,bridge);
        // 鼻背短毛比湿润鼻盘更散光。
        roughnessFactor=mix(roughnessFactor,.84,ridge);
        roughnessFactor=mix(roughnessFactor,.39+.16*ivory,enamel);`}`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        ${e?"":`
          // 用屏幕空间高度差扰动视空间法线，按像素足迹消除远处的闪烁。
          float relief=-.00024*leather*pits+.00018*enamel*ivory;
          vec3 px=-dFdx(vViewPosition),py=-dFdy(vViewPosition);
          vec3 axisX=cross(py,normal),axisY=cross(normal,px);
          float area=dot(px,axisX);
          vec3 slope=axisX*dFdx(relief)+axisY*dFdy(relief);
          normal=normalize(normal-sign(area)*slope/max(abs(area),1.e-9));`}`).replace("#include <opaque_fragment>",`
        outgoingLight+=.10*softPelt*diffuseColor.rgb;
        ${e?`
          // 下颌和兜帽内侧保留暖色环境反射，近景逆光下仍能分出白毛。
          outgoingLight+=diffuseColor.rgb*(.12*milk+.13*canvas);
        `:`
          // 头顶密鬃遮住皮肤的直射光，按植毛区渐隐，耳缘和前额仍接受原有照明。
          float scalp=smoothstep(.944,.978,hq.y)*(1.-smoothstep(.055,.092,hq.x))*
            (1.-smoothstep(.004,.038,hq.z));
          outgoingLight*=1.-scalp*(.68-.15*guard);
          // 桌布反射只落在下颌和鼻盘，阴影里仍能分辨下唇与短鬃的边界。
          float chin=smoothstep(.54,.64,hq.y)*(1.-smoothstep(.695,.743,hq.y))
             *smoothstep(.08,.176,hq.z)*(1.-smoothstep(.11,.208,hq.x));
          outgoingLight+=diffuseColor.rgb*(vec3(.21,.25,.28)*nose+vec3(.31,.34,.36)*chin);
        `}
        #include <opaque_fragment>`)},t.material=r,()=>{t.material=s,p==null||p.dispose(),l.dispose(),r.dispose()}}function Ps(t){const e=t.getObjectByName("reference-whiskers"),a=e==null?void 0:e.geometry;if(!e||!a)return;const s=a.clone(),r=s.getAttribute("position"),f=s.index;if(!f){s.dispose();return}const p=Array.from({length:r.count},(n,o)=>o);function d(n){for(;p[n]!==n;)p[n]=p[p[n]],n=p[n];return n}for(let n=0;n<f.count;n+=3){const o=d(f.getX(n));p[d(f.getX(n+1))]=o,p[d(f.getX(n+2))]=o}const i=new Map,l=new Y;for(let n=0;n<r.count;n++){const o=d(n);i.has(o)||i.set(o,new wo),i.get(o).expandByPoint(l.fromBufferAttribute(r,n))}for(let n=0;n<r.count;n++){const o=d(n),x=i.get(o),b=r.getX(n),h=r.getY(n),m=Math.sign(b),g=x.max.x-x.min.x;if(g<.035)continue;const c=F.clamp((m>0?b-x.min.x:x.max.x-b)/g,0,1),u=Math.sin(o*2.39),v=Math.cos(o*4.13),w=(.019*F.clamp((x.max.y-.116)/.049,-1,1)-.009+.009*u)*c*c+.006*v*Math.sin(Math.PI*c);r.setXYZ(n,b+m*(.027+.014*v)*c*c,h+w,r.getZ(n)+.009*c-.009*(1-c)**3)}return s.computeVertexNormals(),s.computeBoundingBox(),s.computeBoundingSphere(),e.geometry=s,()=>{e.geometry=a,s.dispose()}}function Us(t,e,a){var h;let s;if(t.traverse(m=>{const g=m;g.isSkinnedMesh&&g.material.name===e+"-reference-surface"&&(s=g)}),!s)return()=>{};const r=e==="cat",f=(h=s.material.map)==null?void 0:h.image,p=((f==null?void 0:f.width)??1024)<=768,d=r?Ls(s):Ss(s),i=r?Ps(t):void 0,l=r?As(s,p):void 0,n=r&&a?{value:0}:void 0;n&&it.set(t,n);const o=Xs(s,r,n),x=Bs(s,r,p),b=Fs(s,r,a);return()=>{it.delete(t),l==null||l(),b(),x(),o(),i==null||i(),d==null||d()}}function hn(t,e,a){switch(e){case"fox":return Yo(t,a);case"rogue":return ls(t,a);case"raven":return ps(t);case"mage":return zs(t,a);case"cat":case"boar":return Us(t,e,a)}}function Vs(t,e,a){const s=t.skeleton.bones.findIndex(o=>o.name==="mixamorigHead");if(s<0)return;const r=new De;r.name="FoxMouth",r.visible=!1,r.matrixAutoUpdate=!1,r.matrix.multiplyMatrices(t.skeleton.boneInverses[s],t.bindMatrix);const f=new J(new re(1,24,12),new Fe({color:2296588,side:dt}));f.position.set(.001,.639,.391),f.scale.set(.024,.016,.026);const p=[];for(const o of[-1,1])for(let x=0;x<4;x++){const b=x===3,h=new re(1,12,10),m=h.attributes.position;for(let c=0;c<m.count;c++){const u=m.getY(c),v=b?.0023*(.77+.52*u):.00178;m.setXYZ(c,m.getX(c)*v,u*(b?.007:.0038),m.getZ(c)*.002)}const g=b?.013:.0035*(x+.5);h.rotateZ(-o*(b?.14:.04)),h.translate(.001+o*g,.6435-.001*o*x/3,.413-46*g*g),p.push(h)}const d=new J(xe(p),new Fe({color:7754813}));d.name="FoxTeeth";for(const o of p)o.dispose();const i=new J(new re(1,20,12),new Fe({color:7548720,vertexColors:!0})),l=i.geometry.attributes.position,n=[];for(let o=0;o<l.count;o++){const x=.27+.58*Math.max(0,l.getY(o))+.15*Math.max(0,l.getZ(o));n.push(x,x,x)}return i.geometry.setAttribute("color",new G(n,3)),i.name="FoxTongue",i.scale.set(.013,.005,.011),r.add(f,d,i),t.skeleton.bones[s].add(r),{update(){r.visible=e.x>.0015,i.position.set(.001,.636-.71*e.x,.402-.024*a.x),i.rotation.x=-.17+6*e.x},dispose(){r.removeFromParent();for(const o of[f,d,i])o.geometry.dispose(),o.material.dispose()}}}function _s(t,e,a){const s=t.skeleton.bones.findIndex(o=>o.name==="head");if(s<0)return;const r=new De;r.name="BoarMouth",r.visible=!1,r.matrixAutoUpdate=!1,r.matrix.multiplyMatrices(t.skeleton.boneInverses[s],t.bindMatrix);const f=new re(1,28,16),p=f.attributes.position;for(let o=0;o<p.count;o++){const x=p.getY(o),b=p.getX(o),h=p.getZ(o),m=Math.sign(x)*Math.pow(Math.abs(x),.54),g=Math.sign(b)*Math.pow(Math.abs(b),.54),c=Math.sign(h)*Math.pow(Math.abs(h),.54);p.setXYZ(o,-.004+.054*g,.701+.025*m,.166+.056*c+.018*m-.023*g*g-.003*g)}const d=new J(f,new Fe({side:dt,color:1705990})),i=[];for(let o=0;o<6;o++){const x=o-2.5,b=.01*x,h=new re(1,12,8);h.scale(.0052,.009-6e-4*Math.abs(x),.0046),h.rotateZ(.04*x+.04*Math.sin(o*5)),h.translate(.004+b,.702+48e-5*x*x,.215-.002*x*x),i.push(h)}const l=new J(xe(i),new Fe({color:6506036}));for(const o of i)o.dispose();l.name="BoarIncisors";const n=new J(new re(1,20,10),new Fe({color:4661019}));return n.name="BoarTongue",n.scale.set(.039,.013,.026),r.add(d,l,n),t.skeleton.bones[s].add(r),{update(){r.visible=e.x>.001,d.position.set(0,-.12*e.x,.38*e.x),n.position.set(.004,.684-.83*e.x,.17-.03*a.x),n.rotation.x=e.x*6-.14*a.y},dispose(){r.removeFromParent();for(const o of[d,l,n])o.geometry.dispose(),o.material.dispose()}}}function Ys(t,e,a){const s=t.skeleton.bones.findIndex(b=>b.name==="head");if(s<0)return;const r=new De;r.visible=!1,r.name="CatMouth",r.matrixAutoUpdate=!1,r.matrix.multiplyMatrices(t.skeleton.boneInverses[s],t.bindMatrix);const f=new J(new re(1,24,12),new Fe({color:1705992,side:dt})),p=f.geometry.attributes.position;for(let b=0;b<p.count;b++){const h=p.getY(b);p.setZ(b,Math.min(p.getZ(b),.5+.23*h))}f.name="CatOralCavity",f.scale.set(.062,.035,.059),f.position.set(-.006,.493,.317);const d=new ge(new re(1,24,12),new Q({color:4790299,emissive:2163717,roughness:.91}));d.name="CatTongue",d.geometry.scale(.025,.012,.019),d.geometry.translate(-.006,.481,.315);const i=new yt,l=new yt;i.name="CatTongueBase",l.name="CatTongueTip",i.position.set(-.006,.481,.296),l.position.z=.019,i.add(l),d.add(i);const n=d.geometry.attributes.position,o=new Uint16Array(n.count*4),x=new Float32Array(n.count*4);for(let b=0;b<n.count;b++){const h=Math.exp(-(((n.getX(b)+.006)*265)**2));n.setY(b,n.getY(b)-.0013*h*F.smoothstep(n.getY(b),.481,.49));const m=F.smoothstep(n.getZ(b),.307,.324);o[b*4+1]=1,x[b*4]=1-m,x[b*4+1]=m}return d.geometry.setAttribute("skinIndex",new ue(o,4)),d.geometry.setAttribute("skinWeight",new G(x,4)),d.geometry.computeVertexNormals(),d.bind(new Mo([i,l])),d.material.onBeforeCompile=b=>{b.fragmentShader=b.fragmentShader.replace("#include <opaque_fragment>",`outgoingLight=outgoingLight*.19+vec3(.024,.002,.003);
#include <opaque_fragment>`)},r.add(f,d),t.skeleton.bones[s].add(r),{update(b){r.visible=e.x>.001,i.position.y=.481-.54*e.x,i.position.z=.296-.022*a.x,i.rotation.x=e.x*10;const h=F.clamp(.26*a.x+.18*(a.y-e.x/.01846),-.15,.13);l.rotation.x=r.visible?F.damp(l.rotation.x,h,23,b):0},dispose(){r.removeFromParent(),d.skeleton.dispose();for(const b of[f,d])b.geometry.dispose(),b.material.dispose()}}}const Rt={cat:[.054,.145,.3],fox:[.068,.158,.34],raven:[.059,.17,.32],rogue:[.071,.18,.38],boar:[.077,.205,.42],mage:[.089,.24,.52]};function Es(t,e,a){const s=t==="mage"?.31:t==="cat"?.165:t==="boar"?.24:t==="raven"?.185:.2,[r,f,p]=Rt[t]??Rt.fox;let d=.8+e*a/(2*Math.PI),i=-10,l=s,n=0,o=0,x=0,b=-10,h=!1,m=!1,g=0;return function(u,v,k,w,y,C=!1,M=null,z=0){if(v<=0)return g;const L=h&&!k&&x>.38;h=k,x=k?x+v:0,o=k&&w<.07?o+v:0;const B=u>=i+l;if(y&&t==="mage"&&B&&u-b>.48&&(d=u+.07,m=!0),(C||M)&&(d=Math.max(d,u+.28)),B&&!m&&!C&&!M){const R=x>.36&&o>=.095&&o<.095+v;(L||R)&&d-u<e*.32&&u-b>e*.47&&(d=Math.min(d,u+(L?.055:0)))}const P=!m&&k&&w>.17&&u<d+.36;if(B&&u>=d&&!P){i=b=u,m=!1;const R=a+ ++n*2.399963;l=s*(1+.095*Math.sin(R)),d=u+l+e*(1+.31*Math.cos(R*1.37))}const S=u-i,X=l*.31;if(S<l&&S>X+.043&&S-v<X-1e-8)return g=1,g;const A=Math.max(0,Math.min(1,S<X?S/X:(l-S)/(l-X-.043)));if(g=A*A*(3-2*A),M){const R=Math.max(0,Math.min(1,z/r,M==="hit"?1:(p-z)/(p-f)));g=Math.max(g,R*R*(3-2*R))}return g}}const Bt=[[141,650,35,62,15],[161,651,44,58,16],[179,649,40,55,16],[196,647,32,49,15],[218,641,26,44,13],[239,634,22,39,11],[258,625,18,33,9],[275,615,14,27,7],[289,606,10,20,4],[298,601,7,15,.2],[305,596,4,10,0],[310,590,.3,.4,0]];function Ee(t,e){const a=Math.floor(t),s=t-a,r=l=>Bt[F.clamp(a+l,0,Bt.length-1)][e],f=r(-1),p=r(0),d=r(1),i=r(2);return .5*(2*p+(d-f)*s+(2*f-5*p+4*d-i)*s*s+(3*p-f-3*d+i)*s*s*s)}function At(t,e){const a=[],s=[],r=[],f=[],p=e?5:10,d=e?40:80,i=(t?9:11)*p;for(let o=0;o<=i;o++){const x=o/p,b=Ee(x,0),h=Ee(x,1),m=Ee(x,2),g=Ee(x,t?4:3);for(let c=0;c<d;c++){const u=2*Math.PI*c/d,v=Math.cos(u),k=Math.sin(u),w=1-.125*F.smoothstep(b,168,235),y=m*v*w*(t?.895:1),C=Math.hypot((b-190)/18,(Math.abs(v)-.69+(b-190)*.006)/.066);a.push(v,k>=0&&!t?b:-b);const M=!t&&k>0?1-F.smoothstep(C,.48,1.13):0,z=!t&&k>0?Math.exp(-Math.pow((C-1.15)*5,2)):0,L=Math.pow(Math.max(0,k),t?1:1.42),B=k>=0?g*L:1.35*k,P=h+(t?-B-.45:B)-M*2.1+z*.24;s.push(y*.001,(P-651)*.001,(b-161)*.001);const S=.96+.04*Math.sin(c*3.7+b*.038)+.023*Math.cos(c*8.1+b*.24),A=(t?.086:.174)*(.58+.63*L+.55*Math.pow(L,15))*(.56+.44*F.smoothstep(b,155,193))*(1-.45*F.smoothstep(b,277,310))*S*(1-.62*M)+.013*z;if(c>d/2?r.push(.018,.006,.005):r.push(A,A*.845,A*.626),o){const R=o*d+c,V=o*d+(c+1)%d;t?f.push(R-d,R,V-d,V-d,R,V):f.push(R-d,V-d,R,V-d,V,R)}}}for(let o=1;o<d-1;o++){const x=i*d;t?f.push(0,o,o+1,x,x+o+1,x+o):f.push(0,o+1,o,x,x+o,x+o+1)}const l=new ie;l.setAttribute("position",new G(s,3)),l.setAttribute("uv",new G(a,2)),l.setAttribute("color",new G(r,3)),l.setIndex(f),l.computeVertexNormals();const n=new J(l,new Q({vertexColors:!0,roughness:.59}));return n.material.onBeforeCompile=o=>{o.vertexShader=`varying vec2 billSection;
`+o.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
billSection=uv;`),o.fragmentShader=`
    varying vec2 billSection;
    // 用截面坐标生成连续角质纹，随下喙转动，避免屏幕空间噪点闪动。
    float billHash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    // 平滑插值相邻四点，打散规则纵纹。
    float billNoise(vec2 p){
      vec2 i=floor(p),u=fract(p);
      u=u*u*(3.-2.*u);
      return mix(mix(billHash(i),billHash(i+vec2(1,0)),u.x),
                 mix(billHash(i+vec2(0,1)),billHash(i+1.),u.x),u.y)-.5;
    }
  `+o.fragmentShader.replace("#include <color_fragment>",`
    #include <color_fragment>
    float along=abs(billSection.y)-190.;
    float side=abs(billSection.x);
    float hole=length(vec2(along/17.,(side-.69+along*.006)/.046));
    float aa=clamp(.45*fwidth(hole),.035,.42);
    float cavity=(1.-smoothstep(.67-aa,.67+aa,hole))*step(.0,billSection.y);
    vec2 fiber=vec2(billSection.x*56.+.7*sin(along*.074+side*5.),along*.094);
    float fade=1.-smoothstep(.35,1.4,max(fwidth(fiber.x),fwidth(fiber.y)));
    float grain=fade*billNoise(fiber)+.52*billNoise(fiber*vec2(.23,.54));
    float ridge=1.-smoothstep(.025,.18,side);
    // 上喙保留柔和的角质高光，暗部仍能看清喙缘和开合线。
    float upper=step(.0,billSection.y);
    float lip=smoothstep(.83,.99,side);
    diffuseColor.rgb*=vec3(.79,.88,1.03)*(.81+.32*ridge+.16*grain-.45*lip);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.67,.77,.91)*(1.-.24*ridge),upper);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.002,.0015,.0012),cavity);
  `).replace("#include <roughnessmap_fragment>",`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(.56+.08*grain+.4*cavity-.16*ridge+upper*(.08+.16*ridge),.34,.98);
  `)},n.name=t?"RavenLowerBill":"RavenUpperBill",n}function Ds(t){const e=[],a=[],s=[],r=[],f=[],p=t?18:36,d=t?12:24;for(let n=0;n<=p;n++){const o=n/p,x=1.32+7.59*o,b=Ee(x,0)-161,h=Ee(x,1)-651,m=Ee(x,2)*(.85-.57*F.smoothstep(o,.48,1)),g=1-F.smoothstep(o,.17,.48),c=1-F.smoothstep(o,.79,1);for(let u=0;u<=d;u++){const v=2*u/d-1,k=Math.abs(v),w=1-F.smoothstep(k,.48,.83),y=Math.sqrt(Math.max(0,1-v*v)),C=Math.exp(-v*v*85),M=(.03+.37*w+.16*y-.075*C)*c,z=h+.96*y-.51,L=b*.158*(g*1.12+(1-g)*M);e.push(v*m*.001,z*.001,b*.001),a.push(0,L*.001,0);const B=F.smoothstep(o,.42,.79)*c*w;s.push(0,.0033*B,-.004*B);const P=(.17+.83*w)*(.14+.86*(1-g))*(.4+.6*c)*(1-.4*C);if(r.push(.002+.048*P,7e-4+.006*P,.001+.008*P),n&&u){const S=n*(d+1)+u;f.push(S-d-2,S-1,S,S-d-2,S,S-d-1)}}}const i=new ie;i.setAttribute("position",new G(e,3)),i.setAttribute("color",new G(r,3)),i.setIndex(f),i.morphTargetsRelative=!0,i.morphAttributes.position=[new G(a,3),new G(s,3)],i.computeVertexNormals();const l=new J(i,new Q({vertexColors:!0,roughness:.98,side:be,forceSinglePass:!0}));return l.name="RavenOralFloor",l.visible=!1,l}function Ft(t){const e=new de([new Y(t*.009,.069,.006),new Y(t*.028,.073,.005),new Y(t*.046,.079,-.002),new Y(t*.059,.083,-.017)]),a=new Ue(e,16,.004,8,!1),s=a.attributes.position;for(let r=0;r<=16;r++){const f=e.getPointAt(r/16);for(let p=0;p<=8;p++){const d=r*9+p,i=new Y().fromBufferAttribute(s,d).lerp(f,Math.pow(r/16,3));s.setXYZ(d,i.x,i.y+(t<0?.001:-.002),i.z)}}return a.computeVertexNormals(),new J(a,new Q({color:2235933,roughness:.85}))}function Ts(t){var x,b;const e=t.skeleton,a=e.bones.findIndex(h=>h.name==="head");if(a<0)return;const s=new De;s.name="RavenJawHinge",s.matrixAutoUpdate=!1,s.matrix.makeTranslation(-.0408,.651,.161).premultiply(t.bindMatrix).premultiply(e.boneInverses[a]);const r=(((b=(x=t.material.map)==null?void 0:x.image)==null?void 0:b.width)??2048)<=768,f=At(!0,r),p=At(!1,r),d=Ft(-1),i=Ft(1),l=Ds(r);let n=0;f.add(l);const o=[f,p,d,i];return s.add(...o),e.bones[a].add(s),{speak(h,m,g){const c=F.smoothstep(h,.01,.97);f.rotation.x=.158*c,l.visible=c>.035,l.morphTargetInfluences[0]=c,n=F.damp(n,F.clamp(m,0,1),28,g),l.morphTargetInfluences[1]=c*n},dispose(){s.removeFromParent();for(const h of[...o,l])h.geometry.dispose(),h.material.dispose()}}}const $t={fox:[[.86,.16,.105],[-.81,.05,.095]],mage:[[.87,.82,.14],[-1.08,1.01,.12]],rogue:[[.1,.12,.11],[-.14,.065,.1]],cat:[[.09,-.1,.052],[-.12,-.12,.052]],boar:[[.82,.48,.28],[-.4,-.08,.17]],raven:[[.68,.81,.245],[-.32,.42,.12]]};function qs(t){const[e,a]=$t[t];return new nt(e[0],e[1],a[0],a[1])}const Pe=1.55,lt={radius:Pe,depth:.86},Nt=`
  uniform vec2 amberEye;
  vec2 lidLimits(float x, vec4 motion, float makeup, float human, float gaze, float catEye, float side) {
    // 按角色眼裂宽度让上下睑在闭眼末段提前贴合，避免残余角膜高光从睑缝漏出。
    float elder=human*(1.-makeup);
    float shut = clamp(motion.x+(elder*.055+catEye*.085+makeup*.064+.052*(amberEye.x+amberEye.y))*smoothstep(.68,.92,motion.x),0.,1.);
    float arc = sqrt(max(0.,1.-x*x));
    float seam = -.16 - (human*.22+catEye*.24)*(1.-x*x);
    // 浪人眼头和眼尾收尖，睑缘与角膜在同一条弧线上闭合。
    arc*=mix(1.,.66+.34*arc,makeup);
    // 浪人保留上挑眼尾，眼睑与角膜共用同一开合曲线。
    // 上睑遮住虹膜上缘，读牌时随眼球下移，回看对手时自然打开。
    // 希拉的静息眼裂按原画收窄，眼球裁切与实体睑缘共用此曲线。
    float top = mix(.91,.442-.082*motion.y+.10*clamp(gaze,-.4,.26),makeup);
    float low = mix(-.91,-.56,makeup);
    // 猫的上睑自然压住虹膜上缘，向下读牌时跟随瞳孔，受惊时短暂睁大。
    top -= catEye*(.339-.193*clamp(motion.y,0.,1.));
    // 法师的眉骨压低上睑，警觉时微张；下睑保持托住虹膜。
    top-=elder*(.13-.095*clamp(motion.y,0.,1.));
    low+=.055*elder;
    // 窄眼角色保留眼角，低头时上睑追随虹膜，下睑只作小幅配合。
    float animal=1.-max(human,catEye);
    float follow=human+.86*catEye+animal*(.76-.18*amberEye.x-.10*amberEye.y);
    float track = clamp(gaze,-.48,.26)*follow;
    vec2 open = vec2(low+.14*track,top+.42*track);
    // 内眼角贴向鼻梁，外侧下睑托住眼球。上下睑一起移动泪点，闭合时没有断口。
    float corner=x*side;
    float inner=makeup*smoothstep(.42,.99,-corner);
    float outer=makeup*smoothstep(.04,.96,corner);
    // 浪人下眼睑在外眼角托起，内侧留出泪阜，闭眼时仍归到原睑缝。
    open.x+=.055*inner+.018*outer;
    // 内半弧更接近原画的圆润开口，睑缘仍在眼角固定。
    // 内眼角坐标可为负，显式平方避免移动端求幂产生无效睑缘。
    float medialOffset=(corner+.37)/.37;
    float medialBow=exp(-medialOffset*medialOffset);
    open.y+=makeup*(.124*(1.-x*x)+.079*medialBow)-.145*inner-.046*outer;
    // 希拉外眼角在原画中上扬。睑缘与角膜共用该开口，闭眼仍回归同一接缝。
    open+=vec2(.032*outer);
    // 让下睑最低点略偏内侧，沿虹膜下方形成宽弧，并在两端收进眼角。
    float lowerBow=max(0.,1.-x*x);
    // 中央下睑保留弧度，两端提前收拢，减少内外眼角露出的巩膜。
    open.x+=makeup*(.125*x*x-.078*lowerBow*(1.-.27*corner));
    open.y-=makeup*(.092+.054*x*x);
    return arc*mix(open,vec2(seam),shut)-.15*inner*arc;
  }
`;function js(t,e,a,s,r,f,p,d,i,l){const n=new ie,o=[],x=[],b=f?40:28,h=f||d?8:4;for(const g of[-1,1]){const c=o.length/3;for(let u=0;u<=b;u++){const v=Math.sin((u/b-.5)*Math.PI);for(let k=0;k<=h;k++)if(o.push(v,k/h,g),u<b&&k<h){const w=c+(h+1)*u+k;x.push(w,w+h+1,w+1,w+1,w+h+1,w+h+2)}}}if(r){for(let g=0;g<19;g++){const c=i*(-.46+1.39*g/18+.016*Math.sin(g*4.1)),u=o.length/3;for(let v=0;v<=4;v++){o.push(c,v/4,2,c,v/4,3);const k=u+2*v;v&&x.push(k-2,k-1,k+1,k-2,k+1,k)}}for(let g=0;g<12;g++){const c=i*(.19+.201*Math.floor(g/3)+.036*(g%3)+.009*Math.sin(g*3.7)),u=o.length/3;for(let v=0;v<=3;v++){o.push(c,v/3,-2,c,v/3,-3);const k=u+2*v;v&&x.push(k-2,k-1,k+1,k-2,k+1,k)}}}n.setAttribute("position",new G(o,3)),n.setIndex(x);const m=new zo({uniforms:{amberEye:{value:l},lashSide:{value:i},feline:{value:Number(d)},shape:{value:new Y(t,e,Pe)},relaxed:{value:Number(r)},humanEye:{value:Number(f)},gaze:{value:p},beat:{value:s},pigment:{value:new ve(a)}},transparent:r,forceSinglePass:!0,side:be,vertexShader:`
      ${Nt}
      uniform float humanEye,feline,lashSide;
      uniform vec2 gaze;
      uniform float relaxed;
      uniform vec3 shape;
      uniform vec4 beat;
      varying vec4 lidCoord;
      void main() {
        float x = position.x;
        float edge = sqrt(max(0., 1. - x*x));
        vec2 limits = lidLimits(x,beat,relaxed,humanEye,gaze.y,feline,sign(shape.y));
        float cover = position.z>0.?limits.y:limits.x;
        float outside = position.z*1.06*edge;
        float y = shape.y*x + shape.x*mix(cover,outside,position.y);
        float distanceToRim = abs(outside-cover)*position.y;
        // 上睑中部保留软组织厚度，睫毛根部略向外翻。
        float bulge = (humanEye+.94*feline)*edge*(.026*sin(position.y*3.14159)+.008*exp(-distanceToRim*15.));
        float z = sqrt(max(0.,shape.z*shape.z-x*x-y*y))+.014+bulge;
        lidCoord=vec4(x,position.y,position.z,distanceToRim);
        // 从上睑开合曲线采样根部，闭眼时顺势前倾，眼尾长于眼头。
        if(position.z< -1.5){
          // 睫毛从下睑湿线外侧向下弯，合眼时跟随下睑抬起。
          float t=position.y;
          float fan=smoothstep(.1,.9,x*lashSide);
          float reach=(.043+.152*fan)*(1.+.31*sin(x*43.));
          float baseY=shape.y*x+shape.x*limits.x;
          float baseZ=sqrt(max(0.,shape.z*shape.z-x*x-baseY*baseY))+.023;
          x+=lashSide*reach*t*(.17+.44*fan)+(position.z+2.5)*.062*(1.-.98*t);
          y=baseY-reach*t*(.69+.22*t);
          // 睫梢轻微前翻，侧视时仍能从下睑曲面露出。
          z=baseZ+.024+reach*t*(1.08-.32*t);
        }else if(position.z>1.5){
          float t=position.y;
          float fan=smoothstep(-.52,.94,x*lashSide);
          float reach=(.044+.28*fan)*(1.+.17*sin(x*53.));
          float baseY=shape.y*x+shape.x*limits.y;
          float baseZ=sqrt(max(0.,shape.z*shape.z-x*x-baseY*baseY))+.022;
          // 睫毛末端保留少许几何宽度，使用渐隐处理亚像素尖端。
          float halfWidth=(.018+.054*fan)*(1.-.86*t);
          x+=lashSide*reach*t*(.20+.92*fan)+(position.z-2.5)*2.*halfWidth;
          // 原画外眼角睫毛上挑，眨眼时仍由同一睑缘带动。
          y=baseY+reach*t*(.24+.60*t-.94*beat.x);
          z=baseZ+reach*t*(1.16-.48*t+.26*beat.x);
        }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, z, 1.);
      }`,fragmentShader:`
      uniform vec3 pigment;
      uniform float relaxed,humanEye,feline,lashSide;
      uniform vec4 beat;
      varying vec4 lidCoord;
      void main() {
        float u=lidCoord.x, v=lidCoord.y;
        float upper=step(0.,lidCoord.z);
        float d=lidCoord.w;
        float edge=sqrt(max(0.,1.-u*u));
        float shade=mix(.16,mix(.65,.93,upper),smoothstep(.0,.45,v));
        vec3 skin=pigment;
        if(humanEye>.5){
          float aa=clamp(fwidth(d)*.6,.012,.16);
          // 内眼角只保留细湿线，外眼角的睫根再渐渐加深。
          float outerLid=smoothstep(-.58,.76,u*lashSide);
          float width=mix(.042+relaxed*(.032*outerLid-.022),.084+.067*relaxed,upper)*edge;
          // 眼线向外侧逐渐加宽，保持原画眼尾的细线，并随眨眼收束。
          float liner=relaxed*upper*smoothstep(-.64,.78,u*lashSide);
          width+=.25*liner*edge;
          width*=1.-.38*relaxed*beat.x;
          float lash=1.-smoothstep(width-aa,width+aa,d);
          float crease=exp(-pow(abs(v-.77+.08*u*u)*12.,2.))*upper*beat.x;
          float fold=sin(3.14159*v)*edge;
          float roll=.30+.39*fold+.12*edge-.052*crease+relaxed*.20*smoothstep(.52,.95,v);
          float tear=(1.-upper)*(1.-smoothstep(.0,.09,abs(d-.073)))*(1.-beat.x);
          // 泪膜反光随像素覆盖率过渡，避免形成一条等宽亮线。
          if(relaxed>.5)tear*=.32+.68*(1.-outerLid);
          float age=mix(.77,.98,relaxed);
          shade=roll*age*mix(.58,1.,edge);
          skin=mix(pigment,vec3(.138,.046,.018),relaxed*upper*smoothstep(.38,.97,v)*.65);
          skin=mix(skin*shade,vec3(.013,.004,.003),lash*mix(.52,.97,upper));
          skin+=tear*vec3(.08,.053,.035)*edge*(1.-.65*relaxed);
          // 上睑从深色睫缘过渡到暖棕眼影，浅褶在眨眼时逐渐展开。
          if(relaxed>.5){
            float creaseAt=.61-.14*u*u+.08*beat.x;
            float groove=1.-smoothstep(.012,.10+fwidth(v),abs(v-creaseAt));
            float velvet=.71+.29*smoothstep(.15,.74,v);
            skin*=1.-upper*edge*(1.-velvet+.29*groove);
            skin+=vec3(.026,.010,.003)*upper*fold*(1.-lash);
            // 下睑外侧睫根逐渐加深，内侧保留湿润的泪线。
            float lowerRoot=(1.-upper)*smoothstep(-.64,.54,u*lashSide)*(1.-smoothstep(.04,.48,d));
            skin*=1.-vec3(.21,.28,.30)*lowerRoot;
            // 泪点附近的下睑受光更亮，向外眼角渐隐，闭眼时跟随泪膜消退。
            skin+=vec3(.115,.066,.042)*tear*(1.-outerLid)*smoothstep(.08,.55,edge);
          }
          // 老年眼皮的浅褶沿睑缘收束，外圈逐渐过渡到原画的深色眼窝。
          if(relaxed<.5){
            float groove=abs(v-.67-.07*sin(u*4.)+.16*u*u);
            float wrinkle=1.-smoothstep(.012,.065+fwidth(v),groove);
            skin*=1.-.23*wrinkle*upper*edge*beat.x-.42*smoothstep(.54,1.,v);
          }
        }else if(feline>.5){
          // 眼窝外侧接深色短毛，内侧受鼻梁暖光，闭合时仅留下细弧线。
          float aa=clamp(fwidth(d)*.55,.012,.12);
          // 金色虹膜上方保留厚睑缘，合眼时收成细线。
          float width=.036+upper*(.042+.065*edge)*(1.-.82*beat.x);
          float rim=1.-smoothstep(width-aa,width+aa,d);
          float fold=sin(v*3.14159)*edge;
          float fiber=sin(93.*u+5.*v+2.*sin(21.*u))*(1.-smoothstep(.012,.034,fwidth(u)));
          float velvet=(.36+.43*fold+.17*edge+.047*fiber)*(.62+.38*edge);
          // 睫缘下方的阴影随开度收窄，避免上眼皮出现亮色硬线。
          // 眼睛睁开时，眉骨投影覆盖上睑外圈，消除两条深边之间突兀的浅色条带。
          velvet*=1.-upper*.49*(1.-smoothstep(.035,.26,d));
          velvet*=1.-upper*.68*smoothstep(.12,.88,v)*(1.-smoothstep(.1,.8,beat.x));
          skin=mix(pigment*velvet*vec3(1.,.89,.77),vec3(.021,.008,.004),.94*rim);
        }else skin*=shade;
        if(lidCoord.z< -1.5)skin=vec3(.046,.015,.007)*(1.+v);
        if(lidCoord.z>1.5)skin=vec3(.011,.004,.003)*(1.+.65*v);
        // 睑缘保持实色，向眉骨和卧蚕过渡。睫毛片使用独立坐标，避免末端随眼皮消失。
        float opacity=1.;
        if(relaxed>.5 && abs(lidCoord.z)<1.5){
          float soft=smoothstep(.31,.94,v)*smoothstep(.035,.17,d);
          // 避免睑缘随皮肤一起变透明，保留眼尾的深色收笔。
          float rootInk=upper*(1.-smoothstep(.19,.38,d))*smoothstep(-.54,.63,u*lashSide);
          // 下眼睑只在接触巩膜的区域保持厚度，向面颊连续淡出。
          float lowerFade=smoothstep(.035,.63,v)*smoothstep(.018,.18,d);
          opacity=1.-mix(lowerFade,soft,upper)*(1.-rootInk);
        }
        if(lidCoord.z< -1.5)opacity=.71-.53*v;
        // 合眼时睫毛转为掠射角，减弱细梢造成的锯齿。
        if(lidCoord.z>1.5)opacity=1.-(.74+.18*beat.x)*smoothstep(.32,1.,v);
        gl_FragColor = vec4(skin,opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});return new J(n,m)}function Is(t,e,a,s,r,f,p,d,i){const l=new Q({roughness:.63,metalness:0}),n=new Co;return l.onBeforeCompile=o=>{Object.assign(o.uniforms,{amberEye:{value:i},feline:{value:Number(d)},globeRotation:{value:n},relaxed:{value:Number(s)},humanEye:{value:Number(f)},gaze:{value:p},shape:{value:new fe(t.shape[1]/t.shape[0],e)},irisColor:{value:new ve(t.iris)},sclera:{value:new ve(t.white)},eyeBeat:{value:a},signatureLight:{value:r}}),o.vertexShader=`varying vec3 lens; varying vec3 corneaAxis; varying vec3 localSight; uniform mat3 globeRotation;
`+o.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      lens = position;
      mat3 orbitBasis=mat3(modelViewMatrix)*transpose(globeRotation);
      vec3 forward=normalize(orbitBasis[2]);
      vec3 horizontal=normalize(cross(orbitBasis[1],forward));
      vec3 vertical=cross(forward,horizontal);
      vec3 eyePoint=globeRotation*position;
      // 角膜隆起中心随眼球光轴转动，保留眼眶方向对入射角的影响。
      vec2 domeAxis=mix(eyePoint.xy,position.xy,.66);
      mat3 basis=mat3(horizontal,vertical,forward);
      corneaAxis=basis*vec3(domeAxis,.47);
      // 用正交基还原眼球局部视线，避免眼窝缩放改变折射方向。
      localSight=transpose(globeRotation)*transpose(basis)*(-(modelViewMatrix*vec4(position,1.)).xyz);
    `),o.fragmentShader=`
      varying vec3 lens;
      varying vec3 corneaAxis;
      varying vec3 localSight;
      ${Nt}
      uniform float humanEye;
      uniform vec2 gaze;
      uniform float relaxed;
      uniform float feline;
      uniform mat3 globeRotation;
      uniform vec3 irisColor, sclera;
      uniform vec2 shape;
      uniform vec4 eyeBeat;
      uniform vec3 signatureLight;
    `+o.fragmentShader.replace("#include <map_fragment>",`
      vec3 socket = globeRotation * lens;
      float y = (socket.y - socket.x * shape.y) / shape.x;
      vec2 limits=lidLimits(socket.x,eyeBeat,relaxed,humanEye,gaze.y,feline,sign(shape.y));
      // 在裁切前求像素足迹，避免远座的高光随亚像素移动突然消失。
      float footprint=clamp(max(length(dFdx(socket.xy)),length(dFdy(socket.xy))),.005,.85);
      if (dot(vec2(socket.x,y),vec2(socket.x,y)) > 1. || socket.z < 0. ||
          y > limits.y || y < limits.x || eyeBeat.x>.998) discard;
      float r = length(lens.xy) * mix(1., 1.12, relaxed);
      float spokes = sin(atan(lens.y,lens.x)*34. + r*14.);
      vec3 iris = irisColor * (.91 + spokes*.07) * (1. - .74*smoothstep(.4,.66,r));
      // 其余角色保留圆瞳。
      float pupil = length(lens.xy);

      iris *= .035 + .965*smoothstep(.31,.38,pupil);
      diffuseColor.rgb = mix(iris,sclera,smoothstep(.60,.70,r)) * (.84 - .53*smoothstep(-.48,.74,y));
      if(amberEye.x+amberEye.y>.5){
        // 帽檐与眉弓在虹膜上方投影，底缘反射桌面暖光。瞳孔始终保留暗芯。
        float aa=min(.23,.54*footprint);
        float ring=smoothstep(.335-aa,.385+aa,r)*(1.-smoothstep(.57-aa,.75+aa,r));
        float under=1.-smoothstep(-.49,.21,lens.y);
        float fibers=spokes*(1.-smoothstep(.025,.115,footprint));
        vec3 tint=mix(vec3(.425,.143,.037),vec3(.88,.242,.023),amberEye.x);
        float shade=.53+.47*smoothstep(.0,.49,limits.y-y);
        vec3 eyeBase=mix(vec3(.009,.005,.003),sclera*.56,smoothstep(.63,.84,r));
        diffuseColor.rgb=shade*(eyeBase+tint*ring*(.62+.39*under+.092*fibers));
      }
      if(feline>.5){
        // 深色角膜缘与上睑投影沿球面变化，虹膜下半部保留原画的琥珀色透光。
        float rim=1.-smoothstep(.52,.76,r);
        float sun=1.-smoothstep(-.42,.11,lens.y);
        float fibers=sin(atan(lens.y,lens.x)*53.-r*6.);
        // 下半部呈麦芽金色，远景滤掉细密放射纹。
        float detail=1.-smoothstep(.025,.115,footprint);
        vec3 honey=irisColor*vec3(1.,1.35,1.06)*(.52+.53*sun+detail*(.065*spokes+.04*fibers))*(.18+.82*rim);
        // 酒馆暗光下仍保留竖椭圆轮廓。收缩只改变宽度，瞳孔尖端随曲率自然收拢。
        vec2 axis=lens.xy*vec2(1.13+1.22*signatureLight.x,.88);
        float pupilEdge=length(axis)+.32*abs(axis.x*axis.y);
        float blur=clamp(fwidth(pupilEdge)*.72,.022,.085);
        honey*=.023+.977*smoothstep(.394-blur,.394+blur,pupilEdge);
        // 阴影贴着活动的上眼睑，减轻睁眼时的亮圆环。
        float lidShade=(.78-.54*smoothstep(-.32,.63,y))*(.51+.49*smoothstep(.0,.36,limits.y-y));
        diffuseColor.rgb=mix(honey,sclera,smoothstep(.69,.81,r))*lidShade;
      }
      if(humanEye>.5 && relaxed<.5){
        // 法师的棕金虹膜在上睑下形成投影，保留瞳孔暗芯和下缘反光。
        float aa=clamp(footprint*.45,.018,.13);
        float fiber=spokes*(1.-smoothstep(.02,.1,footprint));
        float rim=smoothstep(.28-aa,.32+aa,r)*(1.-smoothstep(.50,.62,r));
        vec3 hazel=irisColor*(.013+rim*(.53+.37*(1.-smoothstep(-.33,.08,lens.y))+.09*fiber));
        float shadow=(.88-.44*smoothstep(-.38,.52,y))*(.52+.48*smoothstep(0.,.39,limits.y-y));
        diffuseColor.rgb=mix(hazel,sclera*.66,smoothstep(.60-aa,.67+aa,r))*shadow;
      }
      if (relaxed > .5) {
        // 眼睑投影沿上眼线移动，虹膜上缘压暗，避免眼白与虹膜在暗处像平面贴纸。
        float shadow = smoothstep(-.67,.55,y);
        float lidShadow=smoothstep(.0,.44,limits.y-y);
        // 虹膜下缘保留暖色透光，瞳孔与眼白分别压暗，避免高光把眼白冲成亮环。
        float aa=clamp(.46*footprint,.014,.09);
        // 以略高于眼裂中线的光轴安放虹膜，让下方金色弧带露出，保持眼球随骨骼转动。
        // 角膜下的虹膜近似为浅平面，视线折入后求交。边缘厚度平滑归零，保持角膜缘连续。
        vec3 incoming=refract(-normalize(localSight),normalize(lens),1./1.376);
        float chamber=.112*(1.-smoothstep(.55,.83,length(lens.xy)));
        vec2 irisPoint=lens.xy+incoming.xy*(chamber/max(.42,-incoming.z))-vec2(0.,.079);
        // 按原画眼距约 160 像素、虹膜直径约 35 像素校准，瞳孔和虹膜保持同轴。
        float irisR=length(irisPoint)*1.49;
        float ring = smoothstep(.278-aa,.327+aa,irisR) * (1. - smoothstep(.48,.635,irisR));
        float caustic = 1. - smoothstep(-.23,.025,irisPoint.y);
        // 压低直射光下的黄圈，保留朝下的浅棕色虹膜纹理。
        // 暖色透光集中在虹膜下缘，随瞳孔一起转动；上眼睑投影仍以眼眶为准。
        // 瞳孔和放射纹共用光轴，像素不足时依照圆周上的采样距离滤掉细纹。
        float polar=atan(irisPoint.y,irisPoint.x+.00001);
        float grain=sin(polar*19.+1.3*sin(7.*polar)+irisR*6.);
        float filaments=sin(polar*47.+grain*.8-irisR*5.);
        float visible=1.-smoothstep(.012,.062,footprint);
        float rays=grain*.125*visible+filaments*.092*(1.-smoothstep(.008,.032,footprint));
        // 原画虹膜上缘偏深棕，下缘才出现琥珀光，转动时保留这种层次。
        vec3 irisTint=mix(vec3(.83,.66,.56),vec3(1.,.91,.80),caustic);
        vec3 amber = irisColor * irisTint * (.014 + ring * (.37 + .59 * caustic + rays));
        // 虹膜下沿的琥珀透光沿半径收拢，随虹膜转动，远景按像素覆盖率衰减。
        float arcGlow=exp(-pow(abs(irisR-.449)*13.,2.))*caustic;
        amber+=vec3(.066,.044,.011)*ring*arcGlow;
        // 眼白在两侧眼角被眼窝遮蔽，上睑遮光随眨眼移动，虹膜下沿保留环境光。
        float canthus=smoothstep(.44,.99,abs(socket.x));
        float lidDistance=min(limits.y-y,y-limits.x);
        float bounce=smoothstep(.0,.32,lidDistance);
        vec3 ivory=sclera*vec3(.77,.81,.86)*(.43+.55*bounce)*(1.-.56*canthus);
        diffuseColor.rgb = mix(amber, ivory, smoothstep(.59,.69,irisR)) * (.93 - .50 * shadow) * (.39+.61*lidShadow) *
          (1. - .44 * pow(abs(socket.x), 3.));
        // 泪阜在鼻侧眼角，沿睑缘收尖，随眼球裁切和眨眼遮挡。
        float nasal=-socket.x*sign(shape.y);
        float duct=smoothstep(.67,.93,nasal-.22*abs(y+.15));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.047,.031),duct);
        float meniscus=1.-smoothstep(.0,.115,abs(y-limits.x));
        // 原画内眦湿线短而清晰，亮带沿下睑向中央衰减。
        float wetCorner=smoothstep(.26,.79,nasal)*(1.-smoothstep(.88,1.,nasal));
        diffuseColor.rgb+=vec3(.060,.039,.026)*meniscus*wetCorner;

      }
    `).replace("#include <opaque_fragment>",`outgoingLight = diffuseColor.rgb * min(vec3(1.7), reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(.004))) + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
#include <opaque_fragment>`).replace("#include <emissivemap_fragment>",`
      #include <emissivemap_fragment>
      // 角膜高光随相机方向移动，眼球本身不会把反光点一起拖走。
      vec3 reflection = reflect(-normalize(vViewPosition), normal);
      float glint = pow(max(0.,dot(reflection,normalize(vec3(-.36,.51,1.)))),76.);
      float lamp = 1. - smoothstep(.014,.085,length(socket.xy - vec2(-.14,.084) + .045 * normal.xy));
      if(amberEye.x+amberEye.y>.5){
        float spread=.056+.49*footprint;
        vec2 delta=socket.xy-vec2(-.14,.084)+.045*normal.xy;
        lamp=exp(-dot(delta,delta)/(spread*spread))*.064/spread;
      }
      // 浪人小眼裂内的烛光按像素覆盖率过滤，远座摊开光斑但不放大总亮度。
      if(relaxed>.5){
        // 用视线和左上方主灯的半程向量确定角膜亮点，灯芯与暖晕各自按像素面积过滤。
        vec3 halfRay=normalize(normalize(vViewPosition)+normalize(vec3(.29,.38,1.)));
        vec3 deviation=normalize(corneaAxis)-halfRay;
        float distance2=dot(deviation,deviation);
        float blur=.58*footprint*footprint;
        float core=.0052+blur;
        float halo=.012+blur;
        lamp=exp(-distance2/core)*.0102/core+exp(-distance2/halo)*.0024/halo;
        // 掠射角下高光在角膜边缘衰减，避免眼白上形成独立亮点。
        lamp*=smoothstep(.0,.17,limits.y-y)*(1.-smoothstep(.30,.44,length(lens.xy-vec2(0.,.035))));
        glint*=.34;
      }
      // 眼光在角膜遮罩内扫过，闭眼时一并被裁切。
      float sweep = 1. - smoothstep(.04,.28,abs(socket.x - socket.y*.28 - signatureLight.z));
      totalEmissiveRadiance += vec3(1.5,.42,.045) * signatureLight.y * (1.-smoothstep(.15,.78,r))
        + vec3(.45,.83,1.15) * sweep * max(.0,1.-abs(signatureLight.z));
      // 下眼睑的薄泪膜与窗光随视角变化，眨眼时在前面的眼裂裁切内收起。
      float wet = 1.-smoothstep(.01,.077,abs(y-limits.x));
      float windowDot = pow(max(0.,dot(reflection,normalize(vec3(.45,.21,1.)))),122.);
      // 野猪眼球斜度大，压窄侧窗反光，避免侧看时整颗瞳孔泛灰。
      windowDot=mix(windowDot,.55*windowDot*windowDot,amberEye.y);
      // 希拉只保留侧窗的小范围倒影，抑制瞳孔上的蓝灰光幕。
      windowDot=mix(windowDot,.23*windowDot*windowDot,relaxed);
      totalEmissiveRadiance += vec3(.57,.70,.84)*(.19*windowDot+.073*wet*(1.-abs(socket.x)));
      totalEmissiveRadiance += diffuseColor.rgb * eyeBeat.w + vec3(.86,.75,.59)*(glint*.17 + lamp*.48) * mix(1., .68, relaxed);
    `)},{mesh:new J(new re(Pe,36,24),l),orientation:n}}const Gs={cat:.029,fox:.037,raven:.033,rogue:.042,boar:.054,mage:.064};function Zs(t){const e=Gs[t]??.04;let a=0,s=0;return function(f,p){if(p<=0)return s;const d=p/e,i=-Math.expm1(-d);return s+=(a-s)*i+(f-a)*(1-i/d),a=f,s}}function Ws(t,e,a,s,r=0){const f=t.skeleton,p=e==="fox"?"mixamorigHead":e==="rogue"&&!r?"SeatedHeadPivot":"head",d=f.bones.findIndex(y=>y.name===p);if(d<0)return;const i=a.shape[0],l=a.shape[1]/i,n=new Y(0,0,-1),o=e==="rogue"||e==="mage",x=new fe,b=Zs(e),h=new fe(+(e==="raven"),+(e==="boar")),m=a.eyes.map(([y,C,M],z)=>{const[L,B,P]=$t[e][z],S=z?a.shape[3]:-a.shape[2],X=new De;X.name=z?"EyeSocketRight":"EyeSocketLeft",X.matrixAutoUpdate=!1;const A=e==="rogue"?lt.depth:.62;X.matrix.set(i,0,0,y,0,i,0,C,i*L,i*B,i*A,M+r+i*(P-Pe*A),0,0,0,1),X.matrix.premultiply(t.bindMatrix).premultiply(f.boneInverses[d]);const R=s.clone(),V=Is(a,S,R,e==="rogue",n,o,x,e==="cat",h),D=js(l,S,a.lid,R,e==="rogue",o,x,e==="cat",z?1:-1,h);return V.mesh.name="Cornea",D.name="Eyelids",X.add(V.mesh,D),f.bones[d].add(X),{socket:X,globe:V,lids:D,eyelid:R,side:z}}),g=new Y,c=new Y,u=new Y,v=new ut,k=.46;let w=0;return{locate(y){g.setFromMatrixPosition(m[0].socket.matrixWorld),c.setFromMatrixPosition(m[1].socket.matrixWorld),y.copy(g).lerp(c,.5)},aim(y,C,M=!1){C.set(0,0);let z=0;for(const{socket:L,side:B}of m){if(v.copy(L.matrixWorld).invert(),u.copy(y).applyMatrix4(v),u.z<=0)return!1;const P=Math.atan2(u.x,u.z)*Pe,S=(M?F.clamp(P,-k,k):P)*.5;C.x+=S,z+=B?-S:S,C.y+=Math.atan2(u.y,Math.hypot(u.x,u.z))*Pe*.5/l}return w=F.clamp(z,0,M?.31:.09),!0},get convergence(){return w},look(y,C=0,M=-1,z,L=0,B=0,P=0){x.set(y.x,b(y.y,P)),n.set(e==="cat"?C:0,e==="raven"?C:0,e==="rogue"?M:-1);for(const{globe:S,eyelid:X,side:A}of m){X.copy(s),X.x=(z==null?void 0:z.getComponent(A))??s.x;const R=Math.min(L,Math.max(0,.375-Math.abs(y.x))),V=A?-1:1,D=F.clamp(y.x+V*L,-k,k),U=F.lerp(y.x+V*R,D,B);S.mesh.rotation.set(-y.y*l/Pe,U/Pe,0,"YXZ"),S.mesh.updateMatrix(),S.orientation.setFromMatrix4(S.mesh.matrix)}},dispose(){for(const{socket:y,globe:C,lids:M}of m){y.removeFromParent();for(const z of[C.mesh,M])z.geometry.dispose(),z.material.dispose()}}}}const Hs={fox:{jaw:[[0,.64,.409],[.09,.055,.095],.011],material:"Fox fur, eyes and muzzle",eyes:[[-.072,.7765,.321],[.0666,.7666,.33]],shape:[.025,.0072,.33,.3],iris:12481571,white:12364179,lid:10311998,period:4.1,speed:24,movement:`
      float ear = smoothstep(.855,.984,position.y) * smoothstep(.05,.11,abs(position.x));
      transformed.x += sign(position.x) * .018 * ear * twitch;
      // 紧张时耳尖向后收，得意时抬起靠镜片一侧的嘴角。
      transformed.z -= ear * (.024 * twitch + .044 * strain);
      transformed.x -= sign(position.x) * .021 * ear * strain;`},cat:{jaw:[[0,.47,.347],[.1,.065,.081],.013],material:"cat-reference-surface",eyes:[[-.147,.632,.314],[.1305,.632,.313]],shape:[.073,.052,.075,.075],iris:12749625,white:7361846,lid:9924946,period:3.05,speed:35,movement:`
      float ear = smoothstep(.755,.995,position.y) * smoothstep(.09,.22,abs(position.x));
      transformed.x += sign(position.x) * .033 * ear * twitch;
      // 原眼眶是低面数烘焙壳，以实际球面为准向内收口，避免碎三角盖住角膜。
      bool outerEye=position.x>-.00825;
      vec3 orbit=position-(outerEye?eyeB:eyeA);
      vec2 lidPoint=orbit.xy/.073;
      float dome=.073*(dot(lidPoint,outerEye?vec2(-.12,-.12):vec2(.09,-.10))-.225*dot(lidPoint,lidPoint)+.018);
      lidPoint.y=(lidPoint.y-lidPoint.x*(outerEye?eyeShape.w:-eyeShape.z))*(eyeShape.x/eyeShape.y);
      float eyeMask=(1.-smoothstep(.89,1.10,length(lidPoint)))*(1.-smoothstep(.023,.043,abs(orbit.z)));
      transformed.z-=max(0.,orbit.z-dome)*eyeMask;
      // 压耳与竖耳沿耳根渐变，兜帽和脸颊不随耳尖整体移动。
      transformed.y += ear * (.024 * easeFace - .046 * strain - .018 * abs(twitch));
      transformed.z -= .066 * ear * strain;
      transformed.x += sign(position.x) * ear * (.043 * strain - .024 * easeFace);`},boar:{jaw:[[0,.673,.222],[.142,.08,.135],.013],material:"boar-reference-surface",eyes:[[-.0805,.87967,.0885],[.08983,.875,.075]],shape:[.02,.0082,.19,.12],iris:11365689,white:9858641,lid:7356462,period:4.9,speed:18,movement:`
      // 鼻盘在鼻梁前逐渐收窄，保持口缝和两侧獠牙的绑定位置。
      float pad = smoothstep(.176,.259,position.z) * smoothstep(.696,.748,position.y)
                * (1.-smoothstep(.815,.88,position.y)) * (1.-smoothstep(.095,.138,abs(position.x)));
      transformed.x -= .115 * position.x * pad;
      transformed.y -= .09 * (position.y-.762) * pad;
      transformed.x += sign(position.x) * .006 * (response + lipShape.y) * region(vec3(0,.77,.27),vec3(.1,.069,.07));
      transformed.y -= .009 * response * region(vec3(0,.921,.087),vec3(.15,.048,.08));
      // 两片鼻翼分开扩张，鼻梁与獠牙保持稳定。
      float wing = region(vec3(.041,.771,.276),vec3(.046,.043,.054))
                 + region(vec3(-.048,.773,.276),vec3(.046,.043,.054));
      float snort = expression.z + .21*lipShape.y;
      transformed.x += sign(position.x) * .010 * snort * wing;
      transformed.y += .005 * snort * wing;
      transformed.z += .004 * snort * wing;`},raven:{jaw:[[-.039,.609,.285],[.043,.044,.093],.006],material:"Material_0",eyes:[[-.07967,.716,.1595],[-.00208,.7119,.154]],shape:[.0122,.0048,.31,.28],iris:12889715,white:6444871,lid:2300955,period:5.1,speed:20,movement:"transformed.y -= .003 * response * region(vec3(-.041,.724,.151),vec3(.082,.016,.028));"},mage:{jaw:[[.002,.661,.119],[.048,.04,.059],.006],material:"mage-reference-detail",eyes:[[-.0371,.7565,.0983],[.028,.7565,.107]],shape:[.0113,.0037,.04,.075],iris:12288576,white:12032628,lid:10051392,period:5.7,speed:15,movement:`
      ${Wt}
      // 胡须下面保留唇珠和下唇的体积，口缝向里收，嘴角继续固定在原来的笑弧上。
      float upperRoll=1.-smoothstep(.0008,.0046,abs(lipV-.0034));
      float lowerRoll=1.-smoothstep(.0007,.0058,abs(lipV+.0046));
      float cleft=1.-smoothstep(0.,.0029,abs(lipV));
      transformed.z+=lipSpan*(.0013*upperRoll+.002*lowerRoll-.0015*cleft);
      transformed.y-=.19*aperture*lowerRoll;
      // 法师眉骨陡峭，沿眼眶各自的斜面收进角膜下方的皮肤，保留鼻梁和眼尾。
      vec3 orbit = position - socket;
      vec2 slope = socket.x==eyeA.x ? socketSlope.xy : socketSlope.zw;
      float shell = orbit.z-dot(slope,orbit.xy);
      float rim = length(orbit.xy/eyeShape.xy);
      float recess = (1.-smoothstep(.64,1.45,rim))*(1.-smoothstep(.006,.014,abs(shell)));
      transformed.z -= recess*clamp(shell+.0025,0.,.005);
      float cheek = region(vec3(.037,.686,.119),vec3(.034,.035,.055))
                  + region(vec3(-.034,.686,.119),vec3(.034,.035,.055));
      transformed.y += .005 * cheek * easeFace * lipRest;`},rogue:{jaw:[[.002,.686,-.441],[.06,.041,.057],.008],material:"rogue-reference-detail",eyes:[[-.0451,.78658,-.46487],[.05193,.79068,-.46126]],shape:[.0255,.0141,.211,.222],iris:7885097,white:11704203,lid:11427896,period:3.65,speed:29,movement:`
      // 原皮肤在虹膜中心向前突出，按同一眼眶的坡度和弧面为角膜让出空间。
      bool rightEye = position.x > 0.;
      vec3 localEye = position - (rightEye ? eyeB : eyeA);
      vec2 uvEye = localEye.xy / eyeShape.x;
      float socketZ = dot(uvEye, rightEye ? socketSlope.zw : socketSlope.xy);
      // 按角膜椭球的实际弓高退让眼窝，保持眼角与活动睑缘贴合。
      float eyeRadius=${lt.radius};
      float sag=dot(uvEye,uvEye)/(eyeRadius+sqrt(max(0.,eyeRadius*eyeRadius-dot(uvEye,uvEye))));
      float cap=eyeShape.x*(socketZ-${lt.depth}*sag-.052);
      uvEye.y = (uvEye.y - uvEye.x * (rightEye ? eyeShape.w : -eyeShape.z)) * (eyeShape.x/eyeShape.y);
      float shape = (1. - smoothstep(.80,1.48,length(uvEye))) * (1. - smoothstep(.015,.026,abs(localEye.z)));
      transformed.z -= max(.0,localEye.z-cap) * shape;
      transformed+=rogueSculpt(position);
      // 静息嘴角向外上方轻提，发音时还原原有唇缝与牙弓配合。
      float smileSide=sign(position.x-.0034);
      // 发音时保留嘴角的肌肉张力，避免音节之间笑容反复塌下。
      float smileCorner=region(vec3(.0034+.030*smileSide,.705,-.443),vec3(.032,.021,.033))*mix(.39,1.,lipRest);
      // 以鼻下中线为轴延展唇角，固定门齿前的中央区域。开口时保留牙弓两侧的遮挡。
      float lipSide=position.x-.0034;
      float cornerBand=region(vec3(.0034+.029*sign(lipSide),.7046,-.451),vec3(.031,.024,.043));
      // 闭嘴时控制口角横向伸展，发音时回到牙弓配合的基准。
      float closedLip=lipRest*(1.-smoothstep(.001,.003,articulation.x));
      // 按瞳距还原闭唇宽度，左侧口角多展开少许，唇珠留在鼻轴上。
      float closedCornerWidth=mix(.004,.007,smoothstep(-.014,.014,lipSide));
      transformed.x+=mix(.0055,closedCornerWidth,closedLip)*smoothstep(.016,.030,abs(lipSide))*sign(lipSide)*cornerBand;
      // 静息时收平中段唇缝，笑意集中在两个口角，发音时恢复牙弓基准。
      float tipLift=smoothstep(.015,.035,abs(lipSide));
      float cornerRise=mix(.0049,.0058,closedLip);
      transformed.xy+=vec2(.001*smileSide,cornerRise)*smileCorner*tipLift;
      // 原画在眼距对齐后唇线稍低，静息时下移唇部中心，张嘴时与牙弓回到同一基准。
      float restingLipCenter=region(vec3(.0034,.703,-.44),vec3(.041,.025,.041));
      transformed.y-=.0003*closedLip*restingLipCenter;
      // 下唇中央向唇缝收拢，保留两侧弧度，开口时解除静息修形。
      transformed.y+=.0010*closedLip*restingLipCenter*(1.-smoothstep(.694,.704,position.y));
      // 按原画对齐静息唇缝的倾斜，靠近嘴角逐渐校正，中央唇珠保持在鼻下。
      float restLipSlope=clamp(lipSide/.032,-1.,1.);
      float restLipWidth=1.-smoothstep(.032,.043,abs(lipSide));
      float restLipHeight=1.-smoothstep(.011,.023,abs(position.y-.7046));
      float restLipDepth=1.-smoothstep(.014,.030,abs(position.z+.441));
      transformed.y+=.0010*closedLip*restLipSlope*restLipWidth*restLipHeight*restLipDepth;
      // 只整体平移合唇时的中心，让唇珠靠近鼻轴，两侧保持同一高度基准。
      transformed.x+=.0024*closedLip*restingLipCenter;
      // 笑肌从口角向颧骨传递牵引，张口时面颊随下颌轻微内收。
      float cornerLift = position.x < .0034 ? lipPull.x : lipPull.y;
      // 静息合唇时两侧沿同一肌肉张力收拢，真正在说话时保留各自的表情幅度。
      cornerLift=mix(cornerLift,.5*(lipPull.x+lipPull.y),closedLip);
      float cheekBand = region(vec3(.0034+sign(position.x-.0034)*.042,.726,-.454),vec3(.024,.032,.035));
      transformed.y += .0038 * cornerLift * cheekBand;
      transformed.z += .0026 * cornerLift * cheekBand;
      // 口轮匝肌收圆时口角内收，颊部由平滑过的发音幅度牵动，避免随每个音节急跳。
      float buccal=region(vec3(.0034+sign(lipSide)*.048,.707,-.466),vec3(.035,.041,.047));
      float purse=max(0.,lipShape.x);
      float spreadMouth=max(0.,-lipShape.x);
      transformed.y-=.0024*lipShape.y*buccal;
      transformed.x+=sign(lipSide)*(.009*spreadMouth-.012*purse)*buccal;
      transformed.z+=(.007*purse-.0021*lipShape.y)*buccal;
      float lips = region(vec3(.002,.705,-.438),vec3(.047,.026,.036));
      transformed.y -= .27 * (position.y - .705) * lips * response;
      // 抿嘴只收紧唇缝两侧，发音时让位给实时口型。
      transformed.y -= .34 * (position.y - .705) * lips * strain * lipRest;
      transformed.z -= .0022 * lips * strain * lipRest;`}},rt={fox:"Baked",rogue:"rogue-reference-surface",mage:"mage-reference-surface"},Os=`
  float sculptRegion(vec3 p,vec3 center,vec3 radius){
    vec3 d=(p-center)/radius;
    return 1.-smoothstep(.04,1.,dot(d,d));
  }
  vec3 rogueSculpt(vec3 position){
      vec3 transformed=vec3(0.);
      // 按坐姿原画的眼距归一化下颌宽度，颧弓向外展开，颏部在嘴角以下逐渐收尖。
      float jawX=position.x-.002;
      float jawFront=smoothstep(-.552,-.494,position.z)*(1.-smoothstep(.076,.108,abs(jawX)));
      float jawSide=smoothstep(.027,.059,abs(jawX))*(1.-smoothstep(.705,.779,position.y));
      float chinPad=sculptRegion(position,vec3(.002,.654,-.463),vec3(.049,.043,.074));
      float jawArc=smoothstep(.642,.733,position.y);
      float malarSide=smoothstep(.032,.064,abs(jawX))*smoothstep(.719,.753,position.y)*(1.-smoothstep(.756,.787,position.y));
      // 由颧弓过渡到较窄的下颌角，保留贴近耳根的蒙皮区域。
      transformed.x+=sign(jawX)*jawFront*(-.0014*jawSide*jawArc+.0061*malarSide);
      // 颏部至下颌角保持连续弧线，避免把靠近耳侧的轮廓横向拉成方角。
      // 面颊从颧弓下缘饱满地过渡到下颌，侧面向前隆起，避开耳垂和口角。
      float cheekRound=sculptRegion(position,vec3(.002+sign(jawX)*.060,.740,-.483),vec3(.052,.072,.079));
      float lowerArc=smoothstep(.638,.689,position.y)*(1.-smoothstep(.694,.753,position.y));
      float jawRound=lowerArc*smoothstep(.019,.055,abs(jawX))*jawFront;
      // 下颌角向两侧展开，填平颧弓下方的凹陷，避开嘴唇中部。
      transformed.x+=sign(jawX)*(.0017*cheekRound+.0023*jawRound);
      transformed.z+=.0056*cheekRound+.0006*jawRound+.0028*malarSide*jawFront;
      // 颊肉集中在口角外侧，轻微向外和向前展开，唇部和下巴边界保持原有圆度。
      float lowerCheek=sculptRegion(position,vec3(.002+sign(jawX)*.061,.714,-.486),vec3(.037,.049,.066));
      transformed.x+=sign(jawX)*.0037*lowerCheek;
      transformed.z+=.0050*lowerCheek;
      transformed.y-=.0027*jawFront*jawSide*(1.-smoothstep(.035,.067,abs(jawX)));
      // 下唇以下把颏底拉成圆弧，下颌向耳前渐收，侧面保留唇颏沟。
      float chinBase=smoothstep(.610,.647,position.y)*(1.-smoothstep(.663,.697,position.y))
        *(1.-smoothstep(.028,.080,abs(jawX)))*jawFront;
      // 沿整个下颌连续调整高度，避免局部拉动颌角产生凹口。
      float chinSlope=smoothstep(.009,.071,abs(jawX));
      float jawCurve=smoothstep(.602,.648,position.y)*(1.-smoothstep(.676,.721,position.y))*jawFront;
      transformed.y+=(.0016+.003*chinSlope)*jawCurve;
      // 沿颏底中央延长下巴，向两侧平滑归零，避免形成尖角。
      transformed.y-=.0008*chinBase*(1.-smoothstep(.006,.035,abs(jawX)));
      transformed.x+=.103*jawX*chinBase;
      // 收住颏尖前端，让下唇下方的凹面平滑过渡到颏底。
      float chinCurve=smoothstep(.643,.674,position.y);
      transformed.z+=(.003*chinCurve-.0045*(1.-chinCurve))*chinPad;
      // 眉头靠近眼窝，保留外侧眉峰，眼睑边缘不参与眉骨位移。
      // 眉间保留鼻根原有坡度，眉骨位移向眼窝和前额分散，避免压成一条横棱。
      float bridge=1.-smoothstep(.001,.020,abs(position.x-.0034));
      float browBand=smoothstep(.793-.013*bridge,.835,position.y)*(1.-smoothstep(.839,.868,position.y))
        *(1.-.40*bridge)
        *smoothstep(.108,.148,position.z+.620)*(1.-smoothstep(.056,.083,abs(position.x)));
      // 眉头从鼻梁向下内收，眉峰在外眼角内侧抬起，尾端向太阳穴折回。
      float browDistance=abs(position.x-.0034);
      // 眉峰从眉弓中段向眼尾延伸，内侧略低，外端向太阳穴收尖。
      float browPeak=smoothstep(.023,.066,browDistance)*(1.-smoothstep(.066,.085,browDistance));
      transformed.x+=sign(position.x-.0034)*.006*browPeak*browBand;
      // 眉头内侧的旧纹理向上折起，沿额骨压低内缘，避开鼻根与睑缘。
      float browStart=sculptRegion(position,vec3(.016,.831,-.441),vec3(.020,.027,.032));
      // 眉头的尖角向眉体内侧卷收，位移沿眉弓连续衰减。
      float innerTuft=browStart*(1.-smoothstep(.010,.026,browDistance));
      transformed.y-=.0012*browStart+.0012*innerTuft;
      transformed.x+=.15*(position.y-.826)*innerTuft;
      transformed.x+=.0027*browStart;
      // 眉头下缘沿眉弓过渡，压低向上翘起的眉尖，眉尾保持原有厚度。
      transformed.y+=.045*(position.y-.828)*browBand*(1.-smoothstep(.024,.044,browDistance));
      float browRoot=1.-smoothstep(.024,.055,browDistance);
      // 略抬眉头，使原画的自信目光保留柔和眉峰。
      transformed.y-=(.0108+.0032*browRoot-.0004*browPeak)*browBand;
      // 鼻翼向两边展开，鼻尖微微下移，鼻根和上唇维持原位。
      float ala=sculptRegion(position,vec3(.002,.744,-.428),vec3(.025,.016,.030));
      // 按眼距恢复鼻翼宽度，保留鼻孔内壁与鼻梁中轴。
      transformed.x+=.29*(position.x-.002)*ala;
      transformed.y+=.0015*ala;
      transformed.z-=.002*ala;
      // 鼻尖圆顶从鼻背过渡到鼻小柱，两侧鼻翼只在外缘抬起，避免整片向前突出。
      // 圆顶从中心连续衰减至两翼，避免平顶与陡边相接形成横向折痕。
      vec3 dome=(position-vec3(.001,.747,-.417))/vec3(.015,.014,.027);
      float tip=exp(-dot(dome,dome));
      float wing=sculptRegion(position,vec3(.001+sign(position.x-.001)*.014,.741,-.431),vec3(.009,.009,.014));
      // 保留鼻尖中央的圆弧，在较宽范围内收住鼻翼根部的突变。
      // 鼻翼外缘略向前，鼻尖与鼻翼之间留出鼻翼沟。
      // 鼻背下段整体回收，鼻尖保留小圆顶，过渡区延伸到两侧鼻翼根部。
      vec3 lowerBridge=(position-vec3(.001,.753,-.420))/vec3(.023,.024,.043);
      transformed.z+=.0024*tip+.0012*wing-.0058*exp(-dot(lowerBridge,lowerBridge));
      transformed.y-=.0019*tip;
      // 从两眼中点向鼻尖渐进校正鼻轴，鼻翼随鼻头下移，人中和眼窝边缘固定。
      float dorsum=sculptRegion(position,vec3(.001,.763,-.435),vec3(.020,.052,.052));
      float axisWeight=dorsum+ala*(1.-dorsum);
      // 双眼对齐后，鼻尖应落在原画鼻轴上；向鼻根平缓归零。
      transformed.x+=.0017*axisWeight+.0026*ala;
      transformed.y+=.0015*axisWeight-.0004*dorsum;
      // 鼻背上半部保留原画的连续坡度，靠近鼻尖之前逐渐卸去前凸。
      float bridgeRise=smoothstep(.749,.788,position.y);
      transformed.z+=mix(-.0015,.0014,bridgeRise)*dorsum;
      // 人中向下延伸，牙弓与唇线同步下移，鼻翼和颏尖不动。
      float mouthBase=smoothstep(.655,.691,position.y)*(1.-smoothstep(.714,.734,position.y))
        *(1.-smoothstep(.03,.063,abs(position.x-.0034)))*smoothstep(-.49,-.464,position.z);
      // 还原原画较短的鼻唇间距，牙弓同步在 mountHumanMouth 上移六毫米。
      transformed.y-=.0022*mouthBase;
      // 上唇两侧唇峰与下唇中央分别隆起，唇缝和牙弓位置保持一致。
      float lipX=position.x-.0034;
      float lipY=position.y-.7046;
      float lipBody=(1.-smoothstep(.015,.032,abs(lipX)))*smoothstep(-.469,-.449,position.z);
      // 唇珠到两翼保持连续弧面，隆起在唇缝处渐隐以保留开口空间。
      float upperPad=exp(-pow(abs(abs(lipX)-.0074)/.012,2.)-pow(abs(lipY-.007)/.0055,2.))
        *smoothstep(-.001,.004,lipY);
      // 下唇宽度沿唇珠向两侧缓慢收束，中心避开牙弓所需的唇缝。
      float lowerPad=exp(-pow(abs(lipX)/.021,2.)-pow(abs(lipY+.008)/.0068,2.))
        *(1.-smoothstep(-.005,-.001,lipY));
      // 嘴角连同附近面颊向内收，中央开口保留原牙弓间隙。
      float commissure=sculptRegion(vec3(abs(lipX),lipY,position.z),vec3(.038,.006,-.461),vec3(.021,.021,.042));
      transformed.x-=sign(lipX)*.0023*commissure;
      transformed.y+=.0001*lipBody*upperPad;
      // 唇颏沟在下唇后方形成浅弧，向下巴和嘴角平滑衰减，避免下唇投出硬折痕。
      vec3 grooveOffset=(position-vec3(.0034,.683,-.451))/vec3(.028,.014,.042);
      float groovePad=exp(-dot(grooveOffset,grooveOffset))*(1.-smoothstep(.689,.700,position.y));
      transformed.z+=lipBody*(.0024*upperPad+.0038*lowerPad)+.0036*groovePad;
      return transformed;
  }
`,$s=`
  varying vec3 restFace;
  uniform vec4 faceBeat;
  uniform vec2 lipShape;
  uniform vec2 browLift, lipPull, cheekLift;
  uniform vec4 eyeShape, socketSlope;
  uniform float standShift;
  vec3 faceCoord;
  uniform vec3 jawCenter, jawRadius, articulation;
  uniform vec3 expression;
  uniform vec3 eyeA, eyeB;
  uniform float swallow;
  // 绑定空间里的椭球衰减在接缝两侧连续，避免牵动远侧头发。
  float region(vec3 center, vec3 radius) {
    vec3 delta = (faceCoord - center) / radius;
    return 1.0 - smoothstep(.04, 1.0, dot(delta, delta));
  }
`,Ns=`
  varying vec3 restFace;
  uniform vec3 eyeA, eyeB, irisTint, scleraTint, lidTint;
  uniform float lensPass;
  uniform vec2 eyeClosure;
  uniform vec4 eyeShape, faceBeat;
  uniform vec2 irisOffset;
  uniform vec3 articulation;
  uniform float lidCoverage, fittedEye, lowerLid;
`;function Xt(t,e){const a=t==="cat";return t==="mage"||t==="boar"?`
    vec3 mouthLocal = ${e} - ${t==="mage"?"vec3(-.003,.6818,.113)":"vec3(.004,.7056,.245)"};
    float lipU = clamp(mouthLocal.x / ${t==="mage"?".023":".061"}, -1., 1.);
    float lipV = mouthLocal.y - ${t==="mage"?"(.002*lipU*lipU+.0018*lipU)":"(.006*lipU*lipU)"};
    float lipSpan = (1.-lipU*lipU)*(1.-smoothstep(.019,.035,abs(mouthLocal.z)));
    float aperture = articulation.x * lipSpan;
  `:t==="fox"?`
    vec3 mouthLocal = ${e} - vec3(.001,.6428,.424);
    float lipU = clamp(mouthLocal.x / .023, -1., 1.);
    float lipV = mouthLocal.y - (.0014*lipU*lipU-.0021*sin(3.14*lipU));
    float lipSpan = (1.-lipU*lipU)*(1.-smoothstep(.019,.032,abs(mouthLocal.z)));
    float aperture = articulation.x * lipSpan;
  `:!a&&t!=="rogue"?"":`
    vec3 mouthLocal = ${e} - ${a?"vec3(-.006,.508,.359)":"vec3(.0034,.7046,-.438)"};
    float lipU = clamp(mouthLocal.x / ${a?".045":".027"}, -1., 1.);
    float lipV = mouthLocal.y - ${a?"(-.020 * (sqrt(lipU*lipU+.012)-.062))":"(.0028 * lipU * lipU)"};
    float lipSpan = (1. - lipU * lipU) * (1. - smoothstep(.018,.032,abs(mouthLocal.z)));
    float aperture = articulation.x * lipSpan;
  `}const Ks=`
  bool isRight = restFace.x > (eyeA.x + eyeB.x) * .5;
  float lidBeat = isRight ? eyeClosure.y : eyeClosure.x;
  vec3 eyeDelta = restFace - (isRight ? eyeB : eyeA);
  vec2 eyeUV = eyeDelta.xy / eyeShape.xy;
  eyeUV.y -= eyeDelta.x * (isRight ? eyeShape.w : -eyeShape.z) / eyeShape.y;
  float depthMask = 1.0 - smoothstep(.88, 1.34, abs(eyeDelta.z) / eyeShape.x);
  // 狐狸内侧镜框比眼睑向前突出，闭眼时按绑定深度保留金属边，避免眼皮染到镜框上。
  if (lowerLid > 0. && isRight) {
    float innerFrame = (1.-smoothstep(.041,.048,restFace.x))*smoothstep(.338,.344,restFace.z);
    depthMask *= 1.-innerFrame;
  }
  // 狐狸镜片下缘的原画眼白偏低，合眼时连同下眼缘一起遮住。
  float reach = lowerLid * smoothstep(.14, .94, lidBeat) * (isRight ? 1. : .32);
  vec2 lidUV = vec2(eyeUV.x, eyeUV.y < 0. ? eyeUV.y / (1. + reach) : eyeUV.y);
  float rim = dot(lidUV, lidUV);
  float litFace = max(0.0, 1.0 - length(eyeDelta / (eyeShape.x * vec3(3.6,4.0,2.7))));
  vec3 eyeLight = diffuseColor.rgb * litFace * .135;
  float gloss = 0.0;
  float covered = 0.0;
  vec3 closedTint = vec3(0.0);
  if (rim < 2.1 && depthMask > .0) {
    float arch = sqrt(max(0., 1.0 - eyeUV.x * eyeUV.x));
    float upper = arch * (1. - 1.20 * lidBeat);
    float lower = arch * (-1. + .80 * lidBeat);
    float openEye = smoothstep(-.095, .11, min(upper-eyeUV.y, eyeUV.y-lower)) * (1.0 - smoothstep(.89, .996, lidBeat));
    vec2 irisUV = (eyeUV - irisOffset) * vec2(1., eyeShape.y / eyeShape.x);
    irisUV.y += irisUV.x * (isRight ? eyeShape.w : -eyeShape.z);
    float radius = length(irisUV);
    float iris = 1. - smoothstep(.61,.73,radius);
    vec3 pigment = irisTint * mix(.93,.24,smoothstep(.37,.68,radius));
    pigment *= 1. - .95 * (1. - smoothstep(.32,.39,radius));
    vec3 cornea = mix(mix(scleraTint,pigment,iris), lidTint * .25, fittedEye) * (.84 - .57 * smoothstep(-.52,.61,eyeUV.y));
    float highlight = 1. - smoothstep(.027,.096,length(irisUV - vec2(-.135,.08)));
    // 闭眼时眼皮要覆盖原画眼白边界，尤其是斜侧可见的外眼角。
    float lidReach = lidBeat * lidCoverage;
    float edge = 1. - smoothstep(.64 + .46 * lidReach,1.30 + .73 * lidReach,rim);
    // 立体眼睑自带睫毛，底层只为没有眼球组件的角色绘制闭合线。
    float lash = (1. - fittedEye) * (1. - smoothstep(.04,.23,abs(eyeUV.y-upper)));
    vec3 lid = lidTint * (.54 + .21 * eyeUV.y) * (1. - .8 * lash);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(lid,cornea,openEye), depthMask * edge);
    // 合眼时，抑制原眼白及原角膜高光透过眼皮的亮斑。
    covered = (1. - openEye) * edge * depthMask;
    closedTint = lid;
    gloss = openEye * depthMask * edge * (1. - fittedEye);
    eyeLight *= 1.0 - covered;
    eyeLight += gloss * (cornea * faceBeat.w + vec3(1.,.9,.73) * highlight * .68);
  }
`;function Me(t,e,a,s,r){return F.smoothstep(t,e,a)*(1-F.smoothstep(t,s,r))}function mn(t,e,a=!0){const s=e==="rogue"&&!a,r=s?.62:0,f=ds(e),p=Hs[e],d=new fe,i=new Y,l=new fe,n=new Y,o={value:0},x=new nt(0,0,0,e==="raven"?.66:e==="mage"?.58:e==="boar"?.42:.23),b=[];let h;t.traverse(R=>{const V=R;if(!p||!V.isMesh||Array.isArray(V.material))return;const D=!s&&V.material.name===rt[e];if(!D&&V.material.name!==(s?rt.rogue:p.material))return;const U=V.material,_=U.clone();_.normalMap&&_.normalScale.multiplyScalar(1.14),b.push({mesh:V,original:U,local:_}),V.material=_;const j=D||!rt[e]?`
      vec2 seam = vec2(abs(position.x),position.y-${p.jaw[0][1].toFixed(4)});
      float shoulder = (1.-smoothstep(.03,.17,abs(seam.y+.135))) *
        smoothstep(.075,.155,seam.x)*(1.-smoothstep(.225,.36,seam.x));
      float crease = sin(98.*(seam.y+.41*seam.x)+1.8*tailoring.x);
      transformed += normal*(shoulder*crease*(.0012+.001*tailoring.x));
      transformed.y += shoulder*.004*tailoring.x;
    `:"";if(D){_.roughness=Math.max(_.roughness,.74),_.customProgramCacheKey=()=>"table-coat-"+e,_.onBeforeCompile=E=>{E.uniforms.tailoring={value:n},E.vertexShader=`uniform vec3 tailoring;
`+E.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
`+j)};return}V.isSkinnedMesh&&(h=V),_.customProgramCacheKey=()=>"performing-face-v17-"+(m?"oral-":"")+e+(a?"-seat":"-stand"),_.onBeforeCompile=E=>{Object.assign(E.uniforms,{...f.uniforms,eyeClosure:{value:f.lids},standShift:{value:r},jawCenter:{value:new Y(...p.jaw[0])},jawRadius:{value:new Y(...p.jaw[1])},swallow:o,articulation:{value:i},lipShape:{value:d},expression:{value:n},fittedEye:{value:c?1:0},lensPass:g,eyeA:{value:new Y(...p.eyes[0])},eyeB:{value:new Y(...p.eyes[1])},socketSlope:{value:qs(e)},eyeShape:{value:new nt(...p.shape)},irisTint:{value:new ve(p.iris)},scleraTint:{value:new ve(p.white)},lidTint:{value:new ve(p.lid)},lowerLid:{value:e==="fox"?.94:0},lidCoverage:{value:e==="cat"?.19:e==="rogue"?.32:1},faceBeat:{value:x},irisOffset:{value:l}}),E.uniforms.tailoring={value:n};const q=e!=="raven"&&e!=="cat",I=e==="rogue"?`
        // 以耳前颌关节为支点，颏尖沿弧线后收，靠近关节的下颌角只轻微下移。
        float mandible=1.-smoothstep(-.012,.007,lipV);
        float facePlane=smoothstep(-.564,-.497,position.z)*(1.-smoothstep(.073,.094,abs(position.x-.002)));
        float jawMask=mandible*facePlane*smoothstep(.599,.646,position.y);
        vec2 lever=position.yz-vec2(.715,-.563);
        float turnAngle=articulation.x/.125;
        vec2 rotated=mat2(cos(turnAngle),sin(turnAngle),-sin(turnAngle),cos(turnAngle))*lever;
        transformed.yz+=(rotated-lever)*jawMask;
        jaw=0.;
      `:e==="cat"?`
        // 猫的鼻下唇沟较长，张口时须垫托住上唇，下颌从两侧向中心逐渐打开。
        float chin=1.-smoothstep(-.014,.009,lipV);
        jaw*=chin*(.84+.34*lipSpan);
      `:q?`
        float lowerHalf=1.-smoothstep(-.006,.006,lipV);
        float underLip=1.-smoothstep(.004,.026,lipV);
        jaw *= underLip * (.18+.78*lowerHalf);
      `:"",W=j+`
restFace = position;
float response = faceBeat.y;
`+Xt(e,"position")+`float jaw = articulation.x * region(jawCenter, jawRadius);
`+I+`transformed.yz -= vec2(jaw, jaw * .24);
float muzzle = region(jawCenter + vec3(0., .41 * jawRadius.y, 0.), jawRadius * vec3(1., .69, .88));
transformed.x -= (position.x - jawCenter.x) * muzzle * lipShape.x;
transformed.z += jawRadius.z * muzzle * lipShape.x * .39;
`+(e==="cat"||q?`
          float fold = 1. - smoothstep(.002, ${e==="cat"?".023":".012"}, abs(lipV));
          transformed.y += aperture * fold * ${q?"(.22*smoothstep(-.003,.003,lipV)-.065)":"(.30*smoothstep(-.006,.006,lipV)-.12)"};
          transformed.z -= aperture * fold * .26;
        `:"")+`
          float twitch = position.x < 0. ? articulation.y : articulation.z;
          float strain = expression.x;
          float easeFace = expression.y;
          float lipRest = 1. - smoothstep(.04,.82,lipShape.y);
          // 喉结先上提再退回，控制在原下颌下方；不改变张嘴幅度和喙的长度。
          float throat = region(jawCenter - jawRadius * vec3(0.,.87,.48),jawRadius * vec3(.78,.79,1.18));
          transformed.y += jawRadius.y * .086 * swallow * throat * lipRest;
          transformed.z += jawRadius.z * .032 * swallow * throat * lipRest;
          // 取眼眶而非模型原点作左右分界，兼容鸦先生偏轴的长喙。
          vec3 socket = position.x < .5*(eyeA.x+eyeB.x) ? eyeA : eyeB;
          float span = max(.025,eyeB.x-eyeA.x);
          float arch = region(socket+vec3(0.,span*.31,0.),span*vec3(.38,.19,.42));
          ${f.shader||"transformed.y += span * arch * (.027*easeFace*(socket.x==eyeA.x?1.:.33)-.021*strain);"}
        `+p.movement;E.vertexShader=`uniform vec3 tailoring;
`+$s+E.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
faceCoord=position-vec3(0.,0.,standShift);
`+W.replace(/\bposition\b/g,"faceCoord")),e==="rogue"&&(E.vertexShader=Os+E.vertexShader.replace("#include <beginnormal_vertex>",`
          #include <beginnormal_vertex>
          vec3 bindPoint=position-vec3(0.,0.,standShift);
          if(bindPoint.y>.618&&bindPoint.y<.87&&abs(bindPoint.x)<.112&&bindPoint.z>-.555){
            const float h=.0006;
            vec3 dx=vec3(h,0.,0.),dy=vec3(0.,h,0.),dz=vec3(0.,0.,h);
            // 归一化差分步长，避免移动端叉乘后出现极小值。
            vec3 tx=vec3(1.,0.,0.)+(rogueSculpt(bindPoint+dx)-rogueSculpt(bindPoint-dx))/(2.*h);
            vec3 ty=vec3(0.,1.,0.)+(rogueSculpt(bindPoint+dy)-rogueSculpt(bindPoint-dy))/(2.*h);
            vec3 tz=vec3(0.,0.,1.)+(rogueSculpt(bindPoint+dz)-rogueSculpt(bindPoint-dz))/(2.*h);
            objectNormal=normalize(mat3(cross(ty,tz),cross(tz,tx),cross(tx,ty))*objectNormal);
          }
        `));const Z=e==="rogue"?`
        // 原图烘焙的上眼线不会跟随眨眼。将其融入暖色眼窝，保留外眼角的上挑轮廓。
        // 眼影顺着上睑弧度收窄，在眉头下方渐隐，避免两侧出现平直色块。
        float archU=eyeUV.x*(isRight?1.:-1.);
        float archV=eyeUV.y+.66*archU*archU;
        float lidBlend=depthMask*(1.-smoothstep(.76,1.44,abs(archU)))
          *smoothstep(.32,.92,archV)*(1.-smoothstep(1.72,3.55,archV));
        vec3 lidMid=mix(vec3(.192,.064,.032),vec3(.408,.177,.083),smoothstep(.67,2.86,archV));
        diffuseColor.rgb=mix(diffuseColor.rgb,lidMid,.82*lidBlend);
        // 眉弓下沿比上睑更高，按原眉峰的弧线衔接被烘焙发影遮住的皮肤。
        float browSlope=smoothstep(.021,.055,abs(restFace.x-.0034));
        float browBase=mix(.811,.829,browSlope);
        float innerBrow=smoothstep(.008,.03,abs(restFace.x-.0034))
          *(1.-smoothstep(.058,.079,abs(restFace.x-.0034)));
        float browPlane=smoothstep(.791,.807,restFace.y)
          *(1.-smoothstep(browBase-.006,browBase+.004,restFace.y))
          *innerBrow*smoothstep(-.497,-.469,restFace.z);
        vec3 bridgeTone=mix(lidMid,vec3(.243,.086,.042),smoothstep(1.45,3.32,archV));
        diffuseColor.rgb=mix(diffuseColor.rgb,bridgeTone,browPlane*(isRight?.47:.89));
        // 只在额头上方逐步压低油亮反射，保留面部与耳饰原高光。
        float hairTop = smoothstep(.853,.88,restFace.y);
        // 活动唇线两侧用细腻哑光，只有下唇中央保留小范围湿润反光。
        float wetLip=exp(-pow(abs(mouthLocal.x)/.008,2.)-pow(abs(lipV+.007)/.003,2.));
        roughnessFactor=mix(roughnessFactor,.82-.22*wetLip,vermilion);
        roughnessFactor = mix(roughnessFactor,max(.82,roughnessFactor),hairTop);
        vec3 cheek = (restFace - vec3(.001,.759,-.451)) / vec3(.116,.135,.068);
        float skinMask = 1. - smoothstep(.64,1.06,dot(cheek,cheek));
        float lipMask = lipSpan * (1. - smoothstep(.005,.013,abs(lipV)));
        roughnessFactor = mix(roughnessFactor,.78,skinMask * .78);
        roughnessFactor = mix(roughnessFactor,.55,lipMask);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.04,1.02,1.14)+vec3(.045,.009,.015), lipMask);
      `:"",H=e==="fox"?`
        // 烘焙镜片有一处纯白圆斑，限制在镜片内部，压低上睑球状反光，保留镜框及眼白。
        vec3 lensLocal = restFace-eyeB;
        float glass = (1.-smoothstep(.029,.042,length(lensLocal.xy))) * (1.-smoothstep(.033,.065,abs(lensLocal.z)));
        float upperLid = smoothstep(.005,.019,lensLocal.y-lensLocal.x*eyeShape.w) * glass;
        vec3 lidLight = outgoingLight / (vec3(1.)+.64*outgoingLight);
        outgoingLight = mix(outgoingLight,lidLight*vec3(.93,.77,.68),upperLid);
      `:e==="rogue"?`
        // 压缩下唇朝上折面过强的直射光。用动态唇缝隔开牙齿，保留中央湿润的小亮点。
        float lowerVermilion=vermilion*(1.-smoothstep(-.003,-.0004,lipV+aperture));
        vec3 lipDiffuse=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
        vec3 lipShine=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
        float lipIrradiance=lipDiffuse.r/max(.025,diffuseColor.r);
        vec3 satin=lipDiffuse/(1.+.72*lipIrradiance)+lipShine*(.12+.56*wetLip);
        outgoingLight=mix(outgoingLight,satin,lowerVermilion);
        // 唇弓朝上部分保留柔和的漫反射，避免鼻下出现白线。
        float bowSurface=vermilion*smoothstep(.0001,.002,lipV);
        outgoingLight=mix(outgoingLight,lipDiffuse/(1.+.49*lipIrradiance)+.12*lipShine,bowSurface);
        // 眼眶凹处以暖色漫反射衔接活动眼睑，收掉贴图里固定不动的亮边。
        float orbitRadius=length(eyeUV*vec2(.92,.72));
        float orbitFade=depthMask*(1.-smoothstep(1.10,2.02,orbitRadius));
        float orbitalRim=orbitFade*smoothstep(.60,1.04,orbitRadius);
        vec3 ambientSkin=vec3(.208,.073,.032)*(.87+.21*clamp(-eyeUV.y,-1.,1.));
        outgoingLight=mix(outgoingLight,ambientSkin,.42*orbitalRim);
        // 金绿环境光只在发顶收敛，发色仍取自原贴图。
        outgoingLight = mix(outgoingLight, outgoingLight * vec3(.84,.66,.59), hairTop);
        // 额头和鼻梁保留烛光过渡，压缩最亮处，避免正面出现大片发白高光。
        float forehead=smoothstep(.8,.828,restFace.y)*(1.-smoothstep(.85,.877,restFace.y));
        outgoingLight/=1.+.24*forehead*skinMask*max(0.,outgoingLight.r-.42);
        vec3 fill = diffuseColor.rgb * vec3(.38,.30,.24);
        outgoingLight = mix(outgoingLight, .87 * outgoingLight + fill, skinMask);
      `:"";if(E.fragmentShader=(e==="rogue"?Tt:"")+Ns+E.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
`+Ks+Xt(e,"restFace")+(e==="rogue"?`
            // 绑定空间中的唇峰与嘴角随皮肤一起移动，跨 UV 岛仍保持连续。
            float lateralLip=abs(mouthLocal.x);
            // 上缘随发音收放，人中着色使用同一条曲线。
            float lipTop=rogueLipEdge(mouthLocal.x,articulation.x);
            // 合唇时上下唇红向同一口角收尖，开口后恢复发音边缘。
            float restingCorner=(1.-smoothstep(.001,.005,articulation.x))*smoothstep(.018,.030,lateralLip);
            float edgeY=mouthLocal.y-lipTop;
            float pixelLip=clamp(.45*fwidth(edgeY),.00032,.0018);
            float margin=1.-smoothstep(.0014,.0043,abs(edgeY));
            float faceSide=smoothstep(-.019,.018,mouthLocal.x);
            float pigmentGate=(1.-smoothstep(.024,.031,lateralLip))*(1.-smoothstep(.018,.034,abs(mouthLocal.z)));
            // 取原纹理两侧色阶，保留人中亮部和唇红两侧的阴影。
            vec3 skinTone=mix(vec3(.32,.119,.061),vec3(.54,.248,.139),faceSide);
            vec3 lipstick=mix(vec3(.145,.027,.018),vec3(.252,.046,.030),faceSide);
            float skinEdge=smoothstep(-.00112-pixelLip,.0011+pixelLip,edgeY);
            vec3 boundary=mix(lipstick,skinTone,skinEdge)*diffuse;
            diffuseColor.rgb=mix(diffuseColor.rgb,boundary,margin*pigmentGate*.38);
            // 按原画保留下唇中央的圆弧，向两侧嘴角更早变薄。
            float lipBottom=-.0131+.0124*smoothstep(.002,.031,lateralLip)+.0021*restingCorner;
            // 下唇边缘向颏沟自然过渡，消除旧贴图在右下方留下的偏斜三角阴影。
            float lowerLipGroove=lipBottom-lipV;
            float chinBlend=smoothstep(-.001,.003,lowerLipGroove)*(1.-smoothstep(.004,.012,lowerLipGroove))
              *(1.-smoothstep(.014,.025,lateralLip))*pigmentGate;
            vec3 chinColor=skinTone*(.78+.20*smoothstep(.001,.011,lowerLipGroove));
            diffuseColor.rgb=mix(diffuseColor.rgb,chinColor*diffuse,.73*chinBlend);
            // 下唇中央用窄而连续的唇红边缘，近嘴角保留柔和过渡。
            float lowerEdgeWidth=mix(.0010,.0020,smoothstep(.012,.026,lateralLip));
            lowerEdgeWidth=max(lowerEdgeWidth,.55*fwidth(lowerLipGroove));
            float vermilion=pigmentGate*(1.-skinEdge)
              *(1.-smoothstep(-lowerEdgeWidth,lowerEdgeWidth,lowerLipGroove));
            float lipGrain=sin(1540.*mouthLocal.x+1.4*sin(lipV*326.))*(1.-smoothstep(.0006,.002,fwidth(mouthLocal.x)));
            float lowerSheen=1.-smoothstep(.001,.0058,abs(lipV+.0068));
            // 上唇为暖棕红，唇珠下方形成软暗线，下唇中央的亮面向两侧渐隐。
            float centerLip=1.-smoothstep(.004,.022,lateralLip);
            float upperLip=smoothstep(-.002,.001,lipV);
            float meeting=1.-smoothstep(.0002,.0018+pixelLip,abs(lipV));
            vec3 rosewood=mix(vec3(.390,.068,.041),vec3(.260,.055,.033),upperLip);
            rosewood*=.87+.14*faceSide+.11*centerLip;
            // 唇红边缘透出底色，减轻唇线在侧光下的硬边。
            rosewood*=1.-.67*meeting;
            rosewood=mix(rosewood,skinTone,.12*smoothstep(-.003,.0004,edgeY));
            rosewood+=vec3(.038,.015,.009)*lowerSheen*centerLip;
            diffuseColor.rgb=mix(diffuseColor.rgb,rosewood*diffuse*(1.+.041*lipGrain),vermilion*.98);
            // 嘴角从唇缝渐细到酒窝，消除两端旧纹理里的三角亮斑。
            float curl=smoothstep(.024,.034,lateralLip);
            // 延续开口边缘的同一条唇缝，仅在牙弓以外提起末端。
            float creaseY=lipV-.0028*smoothstep(.026,.037,lateralLip);
            float seamWidth=mix(.0018,.0010,curl);
            float line=1.-smoothstep(.0001,seamWidth+pixelLip,abs(creaseY));
            float corner=smoothstep(.023,.030,lateralLip)*(1.-smoothstep(.032,.038,lateralLip))*
              (1.-smoothstep(.0025,.006,abs(creaseY)))*(1.-smoothstep(.018,.038,abs(mouthLocal.z)));
            float dimple=exp(-dot(vec2(lateralLip-.032,creaseY),vec2(lateralLip-.032,creaseY))*58000.);
            // 口角阴影限于唇缝一侧，向脸颊淡出。
            vec3 cheekTone=skinTone*(.98-.12*dimple);
            vec3 lipSeam=mix(cheekTone,lipstick*.19,line*(1.-smoothstep(.030,.038,lateralLip)));
            diffuseColor.rgb=mix(diffuseColor.rgb,lipSeam*diffuse,corner*.93);

          `:"")+(e==="mage"?`
            // 按口缝位置滤掉原画烘进嘴唇的深色胡茬，唇线两端与现有皮肤自然衔接。
            float lipBand=(1.-smoothstep(.003,.008,abs(lipV)))*(1.-smoothstep(.016,.025,abs(mouthLocal.x)))
              *(1.-smoothstep(.015,.031,abs(mouthLocal.z)));
            float wetLip=1.-smoothstep(.0003,.0027,abs(lipV+.0036));
            float furrow=1.-smoothstep(.0001,.0013,abs(lipV));
            float creases=sin(1730.*mouthLocal.x+sin(lipV*370.))*(1.-smoothstep(.0003,.0014,fwidth(mouthLocal.x)));
            vec3 mutedLip=vec3(.222,.059,.033)*(.82+.32*wetLip+.052*creases)*(1.-.79*furrow);
            diffuseColor.rgb=mix(diffuseColor.rgb,mutedLip,lipBand*(.68+.21*furrow));
          `:"")+(e==="cat"||q?`
            // 只在上下唇分开时压暗内侧褶皱，闭嘴时完全保留原画颜色。
            float gap = abs(lipV + .065 * aperture);
            float shade = (1. - smoothstep(.10 * aperture, .26 * aperture + .00065, gap)) *
              smoothstep(0.,.002,aperture);
            ${(e==="mage"||e==="rogue")&&m?`
            // 上唇仅在发音时让出牙弓，斜视时收窄深度，保留嘴角与胡髭遮挡。
            gl_FragDepth=gl_FragCoord.z;
            float lipEdge=min(.12*aperture-lipV,lipV+.34*aperture);
            float softness=clamp(.48*fwidth(lipV),.00026,.0012);
            if(aperture>.002&&lipEdge>.28*softness){
              float backZ=vViewPosition.z+mix(.002,.023,smoothstep(.48,.86,muzzleFacing));
              gl_FragDepth=clamp(.5+.5*(mouthProjection.x+mouthProjection.y/backZ),gl_FragCoord.z,1.);
              shade=1.;
            }
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.021,.003,.004),shade);
            `:e==="fox"&&m?`
            // 上缘沿用狐狸的偏斜口线，仅在实际打开的唇缝中露出牙弓和舌尖。
            float foxRim=min(.14*aperture-lipV,lipV+.44*aperture);
            float aa=clamp(.52*fwidth(lipV),.00035,.0013);
            // 口缝后保留暗色深度，斜看时不让白衬衣或外侧颊毛透进口腔。
            gl_FragDepth=gl_FragCoord.z;
            if(aperture>.002&&foxRim>aa*.38){
              // 沿视线穿过细长吻部时，能看到的口腔深度随转头缩短。
              float backZ=vViewPosition.z+mix(.003,.034,smoothstep(.69,.94,muzzleFacing));
              gl_FragDepth=clamp(.5+.5*(mouthProjection.x+mouthProjection.y/backZ),gl_FragCoord.z,1.);
              shade=1.;
            }
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.005,.004),shade);
            `:e==="boar"&&m?`
            // 上唇紧贴鼻盘，主要向下打开口缝，两侧渐收至獠牙内侧。
            float rimDistance=min(.135*aperture-lipV,lipV+.77*aperture);
            float softness=clamp(fwidth(lipV)*.58,.00055,.002);
            float innerWall=smoothstep(.20,.70,abs(lipU));
            // 在口缝后方保留暗色咽壁的深度。斜视穿过牙弓时仍会被咽壁遮挡。
            gl_FragDepth=gl_FragCoord.z;
            if(aperture>.0015&&rimDistance>softness*.45+aperture*.50*innerWall){
              float backZ=vViewPosition.z+.125;
              gl_FragDepth=clamp(.5+.5*(mouthProjection.x+mouthProjection.y/backZ),gl_FragCoord.z,1.);
            }
            float boarRim=smoothstep(-softness,softness,rimDistance)*smoothstep(.0006,.003,aperture);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.004,.003),boarRim);
            `:q?`
            // 暗部随实际开口改变，舌面与上排门齿只有发音张开时才局部可见。
            float inside = lipV/max(.0001,aperture);
            float tongue = (1.-smoothstep(-.26,-.12,inside))*(1.-smoothstep(.4,.86,abs(lipU)));
            vec3 cavity = vec3(.017,.004,.003)+tongue*vec3(.083,.017,.014);
            ${e==="rogue"||e==="mage"?`
            // 上门牙以鼻中线为基准。轻启嘴唇时先露暗部，再逐渐看到牙冠和唇下阴影。
            float lateral=abs(lipU+.012);
            float toothPos=lateral*3.22;
            float joint=abs(fract(toothPos+.5)-.5);
            float pixel=max(.001,fwidth(toothPos));
            float notch=1.-smoothstep(.005,.075+pixel*.45,joint);
            float edge=.012+.105*lateral*lateral+.025*notch+.018*smoothstep(.88,1.1,toothPos);
            float softness=clamp(.52*fwidth(inside),.023,.12);
            float crown=smoothstep(edge-softness,edge+softness,inside)*(1.-smoothstep(.072,.164,inside));
            float reveal=smoothstep(${e==="mage"?".004,.0078":".0048,.0105"},aperture)*(1.-smoothstep(.33,.72,lateral));
            float enamel=(1.-.37*notch)*(1.-.48*lateral)*(1.-smoothstep(.28,.95,pixel));
            cavity+=${e==="mage"?"vec3(.185,.125,.073)":"vec3(.225,.172,.135)"}*reveal*crown*enamel;
            `:`
            float showTeeth = smoothstep(.0034,.008,aperture) * (1.-smoothstep(.41,.78,abs(lipU)));
            float incisors = smoothstep(.035,.083,inside)*(1.-smoothstep(.14,.18,inside));
            cavity += vec3(.39,.292,.207) * showTeeth * incisors * .29;
            `}
            diffuseColor.rgb=mix(diffuseColor.rgb,cavity,shade);
            `:`
            // 上缘沿用双瓣口线，下缘为圆弧。舌面只在重读时从下唇后露出。
            float halfWidth=sqrt(lipU*lipU+.012)-.07;
            float opening=aperture*(1.32-.98*halfWidth)*(1.-smoothstep(.67,1.,halfWidth));
            float aa=clamp(.68*fwidth(lipV),.0011,.0032);
            float lowerRim=lipV+opening*.82;
            float upperRim=.12*opening-lipV;
            float visible=smoothstep(.0006,.004,opening);
            float inner=smoothstep(-aa,aa,min(lowerRim,upperRim))*visible;
            // 有完整头骨时让口缝透出真实舌面，边缘仍保留唇部的柔和暗部。
            ${m?`
            if(opening>.0016&&min(lowerRim,upperRim)>aa*.45) discard;
            vec3 velvet=vec3(.015,.003,.003);
            `:`
            float rose=smoothstep(.005,.016,opening)*(1.-smoothstep(.26,.7,halfWidth));
            float tip=1.-smoothstep(.125,.30,lowerRim/max(opening,.0005)+.3*halfWidth*halfWidth);
            vec3 velvet=vec3(.012,.002,.003)+vec3(.17,.035,.039)*rose*tip;
            `}
            diffuseColor.rgb=mix(diffuseColor.rgb,velvet,inner);
            `}
          `:"")).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor = mix(mix(roughnessFactor, .78, .35 * litFace), .47, gloss);`+Z).replace("#include <opaque_fragment>",H+(e==="mage"||e==="rogue"?"":`
          // 暖色逆光仅扫过动物头部轮廓，避开眼球与下方服装。
          float fiberRim = pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
          float head = smoothstep(${(p.jaw[0][1]-.05).toFixed(3)},${p.jaw[0][1].toFixed(3)},restFace.y);
          outgoingLight += vec3(.15,.087,.038)*fiberRim*head*(1.-gloss)*clamp(.44+.5*normal.y-.32*normal.x,0.,1.);
        `)+`outgoingLight = mix(outgoingLight, closedTint * vec3(1.25, .94, .85), covered * (.19 + .74 * lidCoverage));
#include <opaque_fragment>`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance += eyeLight;`+(e==="fox"?`
          // 镜面斜线只在单片眼镜的玻璃区域滑过。
          vec3 localLens = restFace - vec3(.0666,.7666,.33);
          float lensMask = (1.-smoothstep(.044,.052,length(localLens.xy))) * smoothstep(-.018,.004,localLens.z);
          totalEmissiveRadiance += vec3(1.2,.86,.41) * lensMask *
            (1.-smoothstep(.001,.012,abs(localLens.x-.42*localLens.y-.09*lensPass)));
        `:"")),e!=="cat"&&m){const O=`varying vec2 mouthProjection;
`+(e!=="boar"?`varying float muzzleFacing;
`:"");E.vertexShader=O+E.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
mouthProjection=vec2(-projectionMatrix[2][2],projectionMatrix[3][2]);`+(e!=="boar"?`
          // 使用头部蒙皮后的朝向，侧座、转头和镜头移动共用同一遮挡计算。
          vec3 muzzleAxis=mat3(modelViewMatrix)*mat3(skinMatrix)*vec3(0.,0.,1.);
          muzzleFacing=dot(normalize(muzzleAxis),normalize(-mvPosition.xyz));
          `:"")),E.fragmentShader=O+E.fragmentShader}}});const m=h&&e==="cat"?Ys(h,i,d):h&&e==="fox"?Vs(h,i,d):h&&(e==="rogue"||e==="mage")?Eo(h,e==="mage",r,i,d):h&&e==="boar"?_s(h,i,d):void 0,g={value:-1},c=h?Ws(h,e,p,x,r):void 0,u=h&&e==="raven"?Ts(h):void 0;let v=0,k=!1,w=0;const y=Math.random()*Math.PI*2;let C=.35+y*.17,M=0,z=0,L=0,B=10;const P=new fe;let S=0;const X=Es(e,p.period,y);function A(R,V,D,U){const _=v*23+y,T=U*((R==null?void 0:R.open)??(V?.48+.29*Math.sin(_)+.16*Math.sin(_*.64):0)),j=Math.min(.08,D);w=F.damp(w,T,T>w?52:38,j),u==null||u.speak(w,((R==null?void 0:R.prepare)??0)*U,j),i.x=u?0:p.jaw[2]*(w<.008?0:w*1.42);const E=R?U*(.44*(R.round-.36)*R.open+.56*R.prepare):.08*w,q=e==="raven"?0:E*.27;d.x=F.damp(d.x,q,26,j),d.y=F.damp(d.y,w,9,j),m==null||m.update(j)}return{locate:c==null?void 0:c.locate,settle(R,V,D,U){if(R<=0)return;const _=F.smootherstep(V,0,e==="cat"?.26:e==="mage"?.46:.36),T=Math.exp(-10*R);f.lids.x=Math.max(f.lids.x,_),f.lids.y=Math.max(f.lids.y,_),x.x=Math.max(x.x,_),x.y*=T,x.z*=T,n.multiplyScalar(T),o.value*=T,f.uniforms.browLift.value.multiplyScalar(T),f.uniforms.lipPull.value.multiplyScalar(T),f.uniforms.cheekLift.value.multiplyScalar(T),i.y*=T,i.z*=T,A(D?wt(e):null,!1,U,.56),c==null||c.look(l,0,-1,f.lids,S,0,U)},update(R,V,D,U,_=!1,T=R,j=0,E=0,q=0,I=0,W=-1,Z=0,H=0,O,oe=0,ee,se=0,$=null,te=0,ne=0){o.value=H,v+=R;const he=U&&!k;he&&(B=0),k=U,B+=R;const K=_?wt(e):null,ce=F.smoothstep(B,0,.18)*(1-F.smoothstep(B,.45,1.06)),me=F.clamp(j,-1,1),le=Math.max(0,-me),ke=Math.max(0,me),N=q-(E?.045:0),Le=e==="raven"&&ke>.24&&N<1.25,Re=Math.max(ne,X(v,R,_,(K==null?void 0:K.open)??w,he,Le||ne>0,$,te)),$e=E?-1:1;n.x=F.damp(n.x,le,14,R),n.y=F.damp(n.y,ke,10,R);const Ve=F.smoothstep(le,.06,.32);let Xe=0,Te=0,Ge=0;switch(e){case"fox":Te=$e*le*(.24*Me(N,0,.064,.18,.29)-.18*Me(N,.28,.36,.46,.63)),Xe=.29*n.y;break;case"raven":Te=$e*le*.3*Me(N,0,.052,.23,.36),Ge=.09*n.y,Xe=.39*ce*(1-.75*n.y);break;case"boar":n.z=le*(Me(N,.02,.115,.15,.25)+.77*Me(N,.27,.35,.39,.51))+ke*Me(N,.09,.26,.34,.62),n.z+=.108*(.5+.5*Math.sin(2.51*v+y)),Xe=.16*n.z;break;case"cat":Xe=Ve*Math.max(Me(N,.12,.175,.204,.28),E?Me(N,.3,.36,.39,.47):0),Ge=.15*n.y;break;case"mage":Xe=Math.max(Ve*Me(N,.1,.34,.46,.78),.15*n.y);break;case"rogue":Ge=-.38*le*Me(N,.025,.16,.45,.74),Te=$e*.1*ke*Me(N,.1,.24,.46,.74);break}const Ne=e==="cat"?.1:e==="raven"?.22:.16;x.x=Math.max(Re,Xe,n.x*Ne+.19*H),x.y=ce,x.z=ce*Math.sin(B*23),A(K,_,T,1);const Ce=v*1.32+y;i.y=.48*Math.max(0,V)+x.z+.48*Math.pow(Math.max(0,Math.sin(Ce)),38),i.z=.48*Math.max(0,-V)+ce*Math.sin(B*19)*.64+.53*Math.pow(Math.max(0,Math.cos(Ce*.81)),44);const _e=e==="rogue"?.08*ce*Math.sign(V):0;if(v>=C){const Je=y+ ++M*2.39996,xt=Math.sin(Je*1.73)>.56;z=Math.cos(Je)*(xt?.021:.056),L=xt?-.073:.024*Math.sin(Je),C=v+p.period*(.205+.092*Math.cos(Je*.61))}const ze=(1-F.smoothstep(Math.abs(V),.06,.24))*(1-F.clamp(D,0,1))*(1-F.clamp(ce,0,1)),Ye=O&&O.lengthSq()>.01&&(c!=null&&c.aim(O,P))?oe*(1-F.clamp(D,0,1)):0,Ke=Ye*((c==null?void 0:c.convergence)??0),Qe=e==="rogue"?.115*ze*F.smoothstep(Math.abs(z),.029,.052)*Math.sign(z):0,Ze=F.lerp(.51*V+Qe,P.x,Ye),qe=F.lerp(.1,P.y,Ye),ye=se>0&&ee&&(c!=null&&c.aim(ee,P,!0))?se:0,at=F.lerp(Ke,(c==null?void 0:c.convergence)??0,ye);S=F.damp(S,at,p.speed*.74,R);const Kt=F.lerp(Ze,P.x,ye),Qt=F.lerp(qe-.55*F.clamp(D,0,1),P.y,ye);l.x=F.damp(l.x,F.clamp(Kt+_e+Te+ze*z,-.31,.31),p.speed,R);const Jt=-.47-(e==="raven"?.29:e==="mage"?.18:0)*ye;l.y=F.damp(l.y,F.clamp(Qt+Ge+ze*L,Jt,.26),p.speed,R),e==="cat"&&(i.y+=Z,i.z-=Z*.72),g.value=W,f.step(R,v,Re,Math.max(Xe,n.x*Ne+.19*H),ce,n.x,n.y,d.y,V,K&&!K.interrupted?K.emphasis:null);const eo=e==="cat"?Math.min(1,I+.062+.085*le+.038*Math.sin(v*1.42+y)):I;return c==null||c.look(l,eo,W,f.lids,S,ye,R),K!=null&&K.interrupted?null:(K==null?void 0:K.emphasis)??d.y},dispose(){m==null||m.dispose(),u==null||u.dispose(),c==null||c.dispose();for(const{mesh:R,local:V,original:D}of b)R.material===V&&(R.material=D),V.dispose()}}}export{sn as C,on as M,an as a,mn as b,en as c,ln as d,cn as e,nn as f,hn as g,rn as h,tn as i,Js as j,xe as m,fn as s};
