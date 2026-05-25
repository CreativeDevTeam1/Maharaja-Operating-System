import{j as e}from"./jsx-runtime-D_zvdyIk.js";import{I as a}from"./input-BDjT2P3z.js";import"./utils-BV97ExwY.js";const H={title:"UI/Input",component:a,tags:["autodocs"],argTypes:{type:{control:"select",options:["text","email","password","number","search","tel","url"]},size:{control:"select",options:["xs","sm","default","lg"]},placeholder:{control:"text"},disabled:{control:"boolean"},"aria-invalid":{control:"boolean"}},args:{type:"text",placeholder:"Type something...",size:"default",disabled:!1}},l={args:{placeholder:"Type something..."},parameters:{ar:{placeholder:"اكتب شيئاً..."}}},o={args:{disabled:!0,placeholder:"Disabled"},parameters:{ar:{placeholder:"معطّل"}}},t={args:{"aria-invalid":!0,placeholder:"Invalid value"},parameters:{ar:{placeholder:"قيمة غير صحيحة"}}},n={args:{type:"password",placeholder:"Enter your password"},parameters:{ar:{placeholder:"أدخل كلمة المرور"}}},c={args:{type:"email",placeholder:"name@example.com"},parameters:{ar:{placeholder:"الاسم@المثال.com"}}},d={args:{type:"file"}},p={render:(q,m)=>{var s;const u=((s=m.globals)==null?void 0:s.direction)==="rtl",r=(h,g)=>u?g:h;return e.jsxs("div",{className:"flex flex-col gap-3 w-80",children:[e.jsx(a,{size:"xs",placeholder:r("Extra small","صغير جداً")}),e.jsx(a,{size:"sm",placeholder:r("Small","صغير")}),e.jsx(a,{size:"default",placeholder:r("Default","عادي")}),e.jsx(a,{size:"lg",placeholder:r("Large","كبير")})]})}},i={render:(q,m)=>{var s;const u=((s=m.globals)==null?void 0:s.direction)==="rtl",r=(h,g)=>u?g:h;return e.jsxs("div",{className:"flex flex-col gap-3 w-80",children:[e.jsx(a,{placeholder:r("Default","افتراضي")}),e.jsx(a,{placeholder:r("Focused","مركّز"),autoFocus:!0}),e.jsx(a,{disabled:!0,placeholder:r("Disabled","معطّل")}),e.jsx(a,{"aria-invalid":!0,placeholder:r("Invalid","غير صحيح")}),e.jsx(a,{type:"password",placeholder:r("Password","كلمة المرور")})]})}};var x,f,b;l.parameters={...l.parameters,docs:{...(x=l.parameters)==null?void 0:x.docs,source:{originalSource:`{
  args: {
    placeholder: "Type something..."
  },
  parameters: {
    ar: {
      placeholder: "اكتب شيئاً..."
    }
  }
}`,...(b=(f=l.parameters)==null?void 0:f.docs)==null?void 0:b.source}}};var v,I,y;o.parameters={...o.parameters,docs:{...(v=o.parameters)==null?void 0:v.docs,source:{originalSource:`{
  args: {
    disabled: true,
    placeholder: "Disabled"
  },
  parameters: {
    ar: {
      placeholder: "معطّل"
    }
  }
}`,...(y=(I=o.parameters)==null?void 0:I.docs)==null?void 0:y.source}}};var w,S,j;t.parameters={...t.parameters,docs:{...(w=t.parameters)==null?void 0:w.docs,source:{originalSource:`{
  args: {
    "aria-invalid": true,
    placeholder: "Invalid value"
  },
  parameters: {
    ar: {
      placeholder: "قيمة غير صحيحة"
    }
  }
}`,...(j=(S=t.parameters)==null?void 0:S.docs)==null?void 0:j.source}}};var z,D,E;n.parameters={...n.parameters,docs:{...(z=n.parameters)==null?void 0:z.docs,source:{originalSource:`{
  args: {
    type: "password",
    placeholder: "Enter your password"
  },
  parameters: {
    ar: {
      placeholder: "أدخل كلمة المرور"
    }
  }
}`,...(E=(D=n.parameters)==null?void 0:D.docs)==null?void 0:E.source}}};var R,F,_;c.parameters={...c.parameters,docs:{...(R=c.parameters)==null?void 0:R.docs,source:{originalSource:`{
  args: {
    type: "email",
    placeholder: "name@example.com"
  },
  parameters: {
    ar: {
      placeholder: "الاسم@المثال.com"
    }
  }
}`,...(_=(F=c.parameters)==null?void 0:F.docs)==null?void 0:_.source}}};var N,P,T;d.parameters={...d.parameters,docs:{...(N=d.parameters)==null?void 0:N.docs,source:{originalSource:`{
  args: {
    type: "file"
  }
}`,...(T=(P=d.parameters)==null?void 0:P.docs)==null?void 0:T.source}}};var A,L,W;p.parameters={...p.parameters,docs:{...(A=p.parameters)==null?void 0:A.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    const t = (en: string, ar: string) => isRtl ? ar : en;
    return <div className="flex flex-col gap-3 w-80">\r
        <Input size="xs" placeholder={t("Extra small", "صغير جداً")} />\r
        <Input size="sm" placeholder={t("Small", "صغير")} />\r
        <Input size="default" placeholder={t("Default", "عادي")} />\r
        <Input size="lg" placeholder={t("Large", "كبير")} />\r
      </div>;
  }
}`,...(W=(L=p.parameters)==null?void 0:L.docs)==null?void 0:W.source}}};var O,U,k;i.parameters={...i.parameters,docs:{...(O=i.parameters)==null?void 0:O.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    const t = (en: string, ar: string) => isRtl ? ar : en;
    return <div className="flex flex-col gap-3 w-80">\r
        <Input placeholder={t("Default", "افتراضي")} />\r
        <Input placeholder={t("Focused", "مركّز")} autoFocus />\r
        <Input disabled placeholder={t("Disabled", "معطّل")} />\r
        <Input aria-invalid placeholder={t("Invalid", "غير صحيح")} />\r
        <Input type="password" placeholder={t("Password", "كلمة المرور")} />\r
      </div>;
  }
}`,...(k=(U=i.parameters)==null?void 0:U.docs)==null?void 0:k.source}}};const J=["Default","Disabled","Invalid","Password","Email","WithFile","Sizes","AllStates"];export{i as AllStates,l as Default,o as Disabled,c as Email,t as Invalid,n as Password,p as Sizes,d as WithFile,J as __namedExportsOrder,H as default};
