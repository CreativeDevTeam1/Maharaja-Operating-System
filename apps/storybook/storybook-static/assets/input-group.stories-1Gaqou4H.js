import{j as e}from"./jsx-runtime-D_zvdyIk.js";import{c,a as A}from"./utils-BV97ExwY.js";import{B as we}from"./button-BoDukDkJ.js";import{I as _e}from"./input-BDjT2P3z.js";import{r as p}from"./index-DzGJhHoF.js";/**
 * @license lucide-react v1.16.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ce=(...s)=>s.filter((t,n,r)=>!!t&&t.trim()!==""&&r.indexOf(t)===n).join(" ").trim();/**
 * @license lucide-react v1.16.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ze=s=>s.replace(/([a-z0-9])([A-Z])/g,"$1-$2").toLowerCase();/**
 * @license lucide-react v1.16.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ke=s=>s.replace(/^([A-Z])|[\s-_]+(\w)/g,(t,n,r)=>r?r.toUpperCase():n.toLowerCase());/**
 * @license lucide-react v1.16.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const S=s=>{const t=ke(s);return t.charAt(0).toUpperCase()+t.slice(1)};/**
 * @license lucide-react v1.16.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var N={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"};/**
 * @license lucide-react v1.16.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ne=s=>{for(const t in s)if(t.startsWith("aria-")||t==="role"||t==="title")return!0;return!1},Ae=p.createContext({}),Re=()=>p.useContext(Ae),Te=p.forwardRef(({color:s,size:t,strokeWidth:n,absoluteStrokeWidth:r,className:u="",children:d,iconNode:x,...R},Ie)=>{const{size:k=24,strokeWidth:T=2,absoluteStrokeWidth:fe=!1,color:Ge="currentColor",className:be=""}=Re()??{},je=r??fe?Number(n??T)*24/Number(t??k):n??T;return p.createElement("svg",{ref:Ie,...N,width:t??k??N.width,height:t??k??N.height,stroke:s??Ge,strokeWidth:je,className:ce("lucide",be,u),...!d&&!Ne(R)&&{"aria-hidden":"true"},...R},[...x.map(([ve,ye])=>p.createElement(ve,ye)),...Array.isArray(d)?d:[d]])});/**
 * @license lucide-react v1.16.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const m=(s,t)=>{const n=p.forwardRef(({className:r,...u},d)=>p.createElement(Te,{ref:d,iconNode:t,className:ce(`lucide-${ze(S(s))}`,`lucide-${s}`,r),...u}));return n.displayName=S(s),n};/**
 * @license lucide-react v1.16.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Se=[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",key:"1nclc0"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]],We=m("eye",Se);/**
 * @license lucide-react v1.16.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ee=[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2",key:"1w4ew1"}],["path",{d:"M7 11V7a5 5 0 0 1 10 0v4",key:"fwvmzm"}]],Ce=m("lock",Ee);/**
 * @license lucide-react v1.16.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Xe=[["path",{d:"m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7",key:"132q7q"}],["rect",{x:"2",y:"4",width:"20",height:"16",rx:"2",key:"izxlao"}]],xe=m("mail",Xe);/**
 * @license lucide-react v1.16.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Le=[["path",{d:"M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384",key:"9njp5v"}]],Be=m("phone",Le);/**
 * @license lucide-react v1.16.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Ve=[["path",{d:"m21 21-4.34-4.34",key:"14j7rj"}],["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}]],h=m("search",Ve);function he({className:s,...t}){return e.jsx("textarea",{"data-slot":"textarea",className:c("flex field-sizing-content min-h-16 w-full rounded-md border border-input bg-transparent px-2.5 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",s),...t})}he.__docgenInfo={description:"",methods:[],displayName:"Textarea"};const qe=A("group/input-group relative flex w-full min-w-0 items-center rounded-md border border-input shadow-xs transition-[color,box-shadow] outline-none in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-3 has-[[data-slot=input-group-control]:focus-visible]:ring-ring/50 has-[[data-slot][aria-invalid=true]]:border-destructive has-[[data-slot][aria-invalid=true]]:ring-3 has-[[data-slot][aria-invalid=true]]:ring-destructive/20 has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>textarea]:h-auto dark:bg-input/30 dark:has-[[data-slot][aria-invalid=true]]:ring-destructive/40 has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pe-1.5 has-[>[data-align=inline-start]]:[&>input]:ps-1.5",{variants:{size:{xs:"h-6",sm:"h-8",default:"h-9",lg:"h-10"}},defaultVariants:{size:"default"}});function a({className:s,size:t="default",...n}){return e.jsx("div",{"data-slot":"input-group","data-size":t,role:"group",className:c(qe({size:t}),s),...n})}const De=A("flex h-auto cursor-text items-center justify-center gap-2 font-medium text-muted-foreground select-none group-data-[disabled=true]/input-group:opacity-50 [&>kbd]:rounded-[calc(var(--radius)-5px)] [&>svg:not([class*='size-'])]:size-4",{variants:{align:{"inline-start":"order-first ps-2 has-[>button]:-ms-1 has-[>kbd]:ms-[-0.15rem]","inline-end":"order-last pe-2 has-[>button]:-me-1 has-[>kbd]:me-[-0.15rem]","block-start":"order-first w-full justify-start px-2.5 pt-2 group-has-[>input]/input-group:pt-2 [.border-b]:pb-2","block-end":"order-last w-full justify-start px-2.5 pb-2 group-has-[>input]/input-group:pb-2 [.border-t]:pt-2"},size:{xs:"py-0.5 text-xs",sm:"py-1 text-sm",default:"py-1.5 text-sm",lg:"py-2 text-base"}},defaultVariants:{align:"inline-start",size:"default"}});function o({className:s,align:t="inline-start",size:n="default",...r}){return e.jsx("div",{role:"group","data-slot":"input-group-addon","data-align":t,className:c(De({align:t,size:n}),s),onClick:u=>{var d,x;u.target.closest("button")||(x=(d=u.currentTarget.parentElement)==null?void 0:d.querySelector("input"))==null||x.focus()},...r})}const Me=A("flex items-center gap-2 shadow-none",{variants:{size:{xs:"h-5 gap-1 rounded-[calc(var(--radius)-5px)] px-1.5 text-xs [&>svg:not([class*='size-'])]:size-3",sm:"h-6 gap-1 rounded-[calc(var(--radius)-5px)] px-1.5 text-xs [&>svg:not([class*='size-'])]:size-3.5",default:"h-7 px-2 text-sm [&>svg:not([class*='size-'])]:size-4",lg:"h-8 px-2.5 text-sm [&>svg:not([class*='size-'])]:size-4","icon-xs":"size-5 rounded-[calc(var(--radius)-5px)] p-0 has-[>svg]:p-0","icon-sm":"size-6 rounded-[calc(var(--radius)-5px)] p-0 has-[>svg]:p-0","icon-default":"size-7 p-0 has-[>svg]:p-0","icon-lg":"size-8 p-0 has-[>svg]:p-0"}},defaultVariants:{size:"default"}});function me({className:s,type:t="button",variant:n="ghost",size:r="default",...u}){return e.jsx(we,{type:t,"data-size":r,variant:n,className:c(Me({size:r}),s),...u})}function l({className:s,...t}){return e.jsx("span",{className:c("flex items-center gap-2 text-sm text-muted-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",s),...t})}function i({className:s,...t}){return e.jsx(_e,{"data-slot":"input-group-control",className:c("flex-1 rounded-none border-0 bg-transparent shadow-none ring-0 focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent",s),...t})}function ge({className:s,...t}){return e.jsx(he,{"data-slot":"input-group-control",className:c("flex-1 resize-none rounded-none border-0 bg-transparent py-2 shadow-none ring-0 focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent",s),...t})}a.__docgenInfo={description:"",methods:[],displayName:"InputGroup",props:{size:{defaultValue:{value:'"default"',computed:!1},required:!1}}};o.__docgenInfo={description:"",methods:[],displayName:"InputGroupAddon",props:{align:{defaultValue:{value:'"inline-start"',computed:!1},required:!1},size:{defaultValue:{value:'"default"',computed:!1},required:!1}}};me.__docgenInfo={description:"",methods:[],displayName:"InputGroupButton",props:{type:{defaultValue:{value:'"button"',computed:!1},required:!1},variant:{defaultValue:{value:'"ghost"',computed:!1},required:!1},size:{defaultValue:{value:'"default"',computed:!1},required:!1}}};l.__docgenInfo={description:"",methods:[],displayName:"InputGroupText"};i.__docgenInfo={description:"",methods:[],displayName:"InputGroupInput"};ge.__docgenInfo={description:"",methods:[],displayName:"InputGroupTextarea"};const Ke={title:"UI/InputGroup",component:a,tags:["autodocs"]},g={render:(s,t)=>{var r;const n=((r=t.globals)==null?void 0:r.direction)==="rtl";return e.jsx(a,{className:"w-80",children:e.jsx(i,{placeholder:n?"اكتب شيئاً...":"Type something..."})})}},I={render:(s,t)=>{var r;const n=((r=t.globals)==null?void 0:r.direction)==="rtl";return e.jsxs(a,{className:"w-80",children:[e.jsx(o,{align:"inline-start",children:e.jsx(l,{children:e.jsx(h,{})})}),e.jsx(i,{placeholder:n?"بحث...":"Search..."})]})}},f={render:(s,t)=>{var r;const n=((r=t.globals)==null?void 0:r.direction)==="rtl";return e.jsxs(a,{className:"w-80",children:[e.jsx(i,{placeholder:n?"أدخل بريدك الإلكتروني":"Enter your email"}),e.jsx(o,{align:"inline-end",children:e.jsx(l,{children:e.jsx(xe,{})})})]})}},G={render:(s,t)=>{var r;const n=((r=t.globals)==null?void 0:r.direction)==="rtl";return e.jsxs(a,{className:"w-80",children:[e.jsx(i,{type:"password",placeholder:n?"أدخل كلمة المرور":"Enter password"}),e.jsx(o,{align:"inline-end",children:e.jsx(me,{children:e.jsx(We,{})})})]})}},b={render:(s,t)=>{var r;const n=((r=t.globals)==null?void 0:r.direction)==="rtl";return e.jsxs(a,{className:"w-80",children:[e.jsx(o,{align:"inline-start",children:e.jsx(l,{children:"https://"})}),e.jsx(i,{placeholder:n?"موقعك.com":"yoursite.com"})]})}},j={render:(s,t)=>{var r;const n=((r=t.globals)==null?void 0:r.direction)==="rtl";return e.jsxs(a,{className:"w-80",children:[e.jsx(o,{align:"inline-start",children:e.jsxs(l,{children:[e.jsx(Be,{}),e.jsx("span",{children:n?"+966":"+1"})]})}),e.jsx(i,{type:"tel",placeholder:n?"05XX XXX XXXX":"(555) 000-0000"})]})}},v={render:(s,t)=>{var r;const n=((r=t.globals)==null?void 0:r.direction)==="rtl";return e.jsxs(a,{className:"w-80",children:[e.jsx(o,{align:"block-start",children:e.jsx(l,{children:n?"اسم المستخدم":"Username"})}),e.jsx(i,{placeholder:n?"أدخل اسم المستخدم":"Enter username"})]})}},y={render:(s,t)=>{var r;const n=((r=t.globals)==null?void 0:r.direction)==="rtl";return e.jsxs(a,{className:"w-80",children:[e.jsx(o,{align:"block-start",children:e.jsx(l,{children:n?"الرسالة":"Message"})}),e.jsx(ge,{placeholder:n?"اكتب رسالتك...":"Write your message...",rows:4})]})}},w={render:(s,t)=>{var r;const n=((r=t.globals)==null?void 0:r.direction)==="rtl";return e.jsxs(a,{className:"w-80","data-disabled":"true",children:[e.jsx(o,{align:"inline-start",children:e.jsx(l,{children:e.jsx(Ce,{})})}),e.jsx(i,{disabled:!0,placeholder:n?"إدخال معطّل":"Disabled input"})]})}},_={render:(s,t)=>{var r;const n=((r=t.globals)==null?void 0:r.direction)==="rtl";return e.jsxs(a,{className:"w-80",children:[e.jsx(o,{align:"inline-start",children:e.jsx(l,{children:e.jsx(xe,{})})}),e.jsx(i,{"aria-invalid":!0,value:n?"بريد@غير صحيح":"invalid@"})]})}},z={render:(s,t)=>{var u;const n=((u=t.globals)==null?void 0:u.direction)==="rtl",r=(d,x)=>n?x:d;return e.jsxs("div",{className:"flex flex-col gap-3 w-80",children:[e.jsxs(a,{size:"xs",children:[e.jsx(o,{align:"inline-start",size:"xs",children:e.jsx(l,{children:e.jsx(h,{})})}),e.jsx(i,{placeholder:r("Extra small","صغير جداً")})]}),e.jsxs(a,{size:"sm",children:[e.jsx(o,{align:"inline-start",size:"sm",children:e.jsx(l,{children:e.jsx(h,{})})}),e.jsx(i,{placeholder:r("Small","صغير")})]}),e.jsxs(a,{size:"default",children:[e.jsx(o,{align:"inline-start",size:"default",children:e.jsx(l,{children:e.jsx(h,{})})}),e.jsx(i,{placeholder:r("Default","عادي")})]}),e.jsxs(a,{size:"lg",children:[e.jsx(o,{align:"inline-start",size:"lg",children:e.jsx(l,{children:e.jsx(h,{})})}),e.jsx(i,{placeholder:r("Large","كبير")})]})]})}};var W,E,C;g.parameters={...g.parameters,docs:{...(W=g.parameters)==null?void 0:W.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    return <InputGroup className="w-80">\r
        <InputGroupInput placeholder={isRtl ? "اكتب شيئاً..." : "Type something..."} />\r
      </InputGroup>;
  }
}`,...(C=(E=g.parameters)==null?void 0:E.docs)==null?void 0:C.source}}};var X,L,B;I.parameters={...I.parameters,docs:{...(X=I.parameters)==null?void 0:X.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    return <InputGroup className="w-80">\r
        <InputGroupAddon align="inline-start">\r
          <InputGroupText><Search /></InputGroupText>\r
        </InputGroupAddon>\r
        <InputGroupInput placeholder={isRtl ? "بحث..." : "Search..."} />\r
      </InputGroup>;
  }
}`,...(B=(L=I.parameters)==null?void 0:L.docs)==null?void 0:B.source}}};var V,q,D;f.parameters={...f.parameters,docs:{...(V=f.parameters)==null?void 0:V.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    return <InputGroup className="w-80">\r
        <InputGroupInput placeholder={isRtl ? "أدخل بريدك الإلكتروني" : "Enter your email"} />\r
        <InputGroupAddon align="inline-end">\r
          <InputGroupText><Mail /></InputGroupText>\r
        </InputGroupAddon>\r
      </InputGroup>;
  }
}`,...(D=(q=f.parameters)==null?void 0:q.docs)==null?void 0:D.source}}};var M,P,$;G.parameters={...G.parameters,docs:{...(M=G.parameters)==null?void 0:M.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    return <InputGroup className="w-80">\r
        <InputGroupInput type="password" placeholder={isRtl ? "أدخل كلمة المرور" : "Enter password"} />\r
        <InputGroupAddon align="inline-end">\r
          <InputGroupButton><Eye /></InputGroupButton>\r
        </InputGroupAddon>\r
      </InputGroup>;
  }
}`,...($=(P=G.parameters)==null?void 0:P.docs)==null?void 0:$.source}}};var U,O,Z;b.parameters={...b.parameters,docs:{...(U=b.parameters)==null?void 0:U.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    return <InputGroup className="w-80">\r
        <InputGroupAddon align="inline-start">\r
          <InputGroupText>{isRtl ? "https://" : "https://"}</InputGroupText>\r
        </InputGroupAddon>\r
        <InputGroupInput placeholder={isRtl ? "موقعك.com" : "yoursite.com"} />\r
      </InputGroup>;
  }
}`,...(Z=(O=b.parameters)==null?void 0:O.docs)==null?void 0:Z.source}}};var K,F,H;j.parameters={...j.parameters,docs:{...(K=j.parameters)==null?void 0:K.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    return <InputGroup className="w-80">\r
        <InputGroupAddon align="inline-start">\r
          <InputGroupText><Phone /><span>{isRtl ? "+966" : "+1"}</span></InputGroupText>\r
        </InputGroupAddon>\r
        <InputGroupInput type="tel" placeholder={isRtl ? "05XX XXX XXXX" : "(555) 000-0000"} />\r
      </InputGroup>;
  }
}`,...(H=(F=j.parameters)==null?void 0:F.docs)==null?void 0:H.source}}};var J,Q,Y;v.parameters={...v.parameters,docs:{...(J=v.parameters)==null?void 0:J.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    return <InputGroup className="w-80">\r
        <InputGroupAddon align="block-start">\r
          <InputGroupText>{isRtl ? "اسم المستخدم" : "Username"}</InputGroupText>\r
        </InputGroupAddon>\r
        <InputGroupInput placeholder={isRtl ? "أدخل اسم المستخدم" : "Enter username"} />\r
      </InputGroup>;
  }
}`,...(Y=(Q=v.parameters)==null?void 0:Q.docs)==null?void 0:Y.source}}};var ee,te,re;y.parameters={...y.parameters,docs:{...(ee=y.parameters)==null?void 0:ee.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    return <InputGroup className="w-80">\r
        <InputGroupAddon align="block-start">\r
          <InputGroupText>{isRtl ? "الرسالة" : "Message"}</InputGroupText>\r
        </InputGroupAddon>\r
        <InputGroupTextarea placeholder={isRtl ? "اكتب رسالتك..." : "Write your message..."} rows={4} />\r
      </InputGroup>;
  }
}`,...(re=(te=y.parameters)==null?void 0:te.docs)==null?void 0:re.source}}};var ne,se,ae;w.parameters={...w.parameters,docs:{...(ne=w.parameters)==null?void 0:ne.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    return <InputGroup className="w-80" data-disabled="true">\r
        <InputGroupAddon align="inline-start">\r
          <InputGroupText><Lock /></InputGroupText>\r
        </InputGroupAddon>\r
        <InputGroupInput disabled placeholder={isRtl ? "إدخال معطّل" : "Disabled input"} />\r
      </InputGroup>;
  }
}`,...(ae=(se=w.parameters)==null?void 0:se.docs)==null?void 0:ae.source}}};var oe,ie,le;_.parameters={..._.parameters,docs:{...(oe=_.parameters)==null?void 0:oe.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    return <InputGroup className="w-80">\r
        <InputGroupAddon align="inline-start">\r
          <InputGroupText><Mail /></InputGroupText>\r
        </InputGroupAddon>\r
        <InputGroupInput aria-invalid value={isRtl ? "بريد@غير صحيح" : "invalid@"} />\r
      </InputGroup>;
  }
}`,...(le=(ie=_.parameters)==null?void 0:ie.docs)==null?void 0:le.source}}};var ue,de,pe;z.parameters={...z.parameters,docs:{...(ue=z.parameters)==null?void 0:ue.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    const t = (en: string, ar: string) => isRtl ? ar : en;
    return <div className="flex flex-col gap-3 w-80">\r
        <InputGroup size="xs">\r
          <InputGroupAddon align="inline-start" size="xs">\r
            <InputGroupText><Search /></InputGroupText>\r
          </InputGroupAddon>\r
          <InputGroupInput placeholder={t("Extra small", "صغير جداً")} />\r
        </InputGroup>\r
\r
        <InputGroup size="sm">\r
          <InputGroupAddon align="inline-start" size="sm">\r
            <InputGroupText><Search /></InputGroupText>\r
          </InputGroupAddon>\r
          <InputGroupInput placeholder={t("Small", "صغير")} />\r
        </InputGroup>\r
\r
        <InputGroup size="default">\r
          <InputGroupAddon align="inline-start" size="default">\r
            <InputGroupText><Search /></InputGroupText>\r
          </InputGroupAddon>\r
          <InputGroupInput placeholder={t("Default", "عادي")} />\r
        </InputGroup>\r
\r
        <InputGroup size="lg">\r
          <InputGroupAddon align="inline-start" size="lg">\r
            <InputGroupText><Search /></InputGroupText>\r
          </InputGroupAddon>\r
          <InputGroupInput placeholder={t("Large", "كبير")} />\r
        </InputGroup>\r
      </div>;
  }
}`,...(pe=(de=z.parameters)==null?void 0:de.docs)==null?void 0:pe.source}}};const Fe=["Default","WithIconStart","WithIconEnd","WithButtonEnd","WithTextAddon","WithPhonePrefix","WithBlockLabel","WithTextarea","Disabled","Invalid","Sizes"];export{g as Default,w as Disabled,_ as Invalid,z as Sizes,v as WithBlockLabel,G as WithButtonEnd,f as WithIconEnd,I as WithIconStart,j as WithPhonePrefix,b as WithTextAddon,y as WithTextarea,Fe as __namedExportsOrder,Ke as default};
