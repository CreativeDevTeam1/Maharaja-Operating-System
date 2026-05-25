import{j as r}from"./jsx-runtime-D_zvdyIk.js";import{B as e}from"./button-BoDukDkJ.js";import"./utils-BV97ExwY.js";import"./index-DzGJhHoF.js";const W={title:"UI/Button",component:e,tags:["autodocs"],argTypes:{variant:{control:"select",options:["default","outline","secondary","ghost","destructive","link"]},size:{control:"select",options:["xs","sm","default","lg","icon","icon-xs","icon-sm","icon-lg"]},disabled:{control:"boolean"},children:{control:"text"}},args:{children:"Button",variant:"default",size:"default",disabled:!1}},a={args:{children:"Button"},parameters:{ar:{children:"زر"}}},s={args:{variant:"outline",children:"Button"},parameters:{ar:{children:"زر"}}},o={args:{variant:"secondary",children:"Button"},parameters:{ar:{children:"زر"}}},i={args:{variant:"ghost",children:"Button"},parameters:{ar:{children:"زر"}}},c={args:{variant:"destructive",children:"حذف"},parameters:{ar:{children:"حذف"}}},l={args:{variant:"link",children:"Button"},parameters:{ar:{children:"رابط"}}},d={args:{disabled:!0,children:"Button"},parameters:{ar:{children:"زر"}}},u={render:(F,p)=>{var n;const t=((n=p.globals)==null?void 0:n.direction)==="rtl";return r.jsxs("div",{className:"flex items-center gap-3",children:[r.jsx(e,{size:"xs",children:t?"صغير جداً":"Extra Small"}),r.jsx(e,{size:"sm",children:t?"صغير":"Small"}),r.jsx(e,{size:"default",children:t?"عادي":"Default"}),r.jsx(e,{size:"lg",children:t?"كبير":"Large"})]})}},m={render:(F,p)=>{var h;const t=((h=p.globals)==null?void 0:h.direction)==="rtl",n=(H,J)=>t?J:H;return r.jsxs("div",{className:"flex flex-wrap gap-3",children:[r.jsx(e,{variant:"default",children:n("Default","افتراضي")}),r.jsx(e,{variant:"outline",children:n("Outline","محدد")}),r.jsx(e,{variant:"secondary",children:n("Secondary","ثانوي")}),r.jsx(e,{variant:"ghost",children:n("Ghost","شفاف")}),r.jsx(e,{variant:"destructive",children:n("Destructive","حذف")}),r.jsx(e,{variant:"link",children:n("Link","رابط")})]})}};var g,v,B;a.parameters={...a.parameters,docs:{...(g=a.parameters)==null?void 0:g.docs,source:{originalSource:`{
  args: {
    children: "Button"
  },
  parameters: {
    ar: {
      children: "زر"
    }
  }
}`,...(B=(v=a.parameters)==null?void 0:v.docs)==null?void 0:B.source}}};var x,f,S;s.parameters={...s.parameters,docs:{...(x=s.parameters)==null?void 0:x.docs,source:{originalSource:`{
  args: {
    variant: "outline",
    children: "Button"
  },
  parameters: {
    ar: {
      children: "زر"
    }
  }
}`,...(S=(f=s.parameters)==null?void 0:f.docs)==null?void 0:S.source}}};var j,y,z;o.parameters={...o.parameters,docs:{...(j=o.parameters)==null?void 0:j.docs,source:{originalSource:`{
  args: {
    variant: "secondary",
    children: "Button"
  },
  parameters: {
    ar: {
      children: "زر"
    }
  }
}`,...(z=(y=o.parameters)==null?void 0:y.docs)==null?void 0:z.source}}};var D,b,R;i.parameters={...i.parameters,docs:{...(D=i.parameters)==null?void 0:D.docs,source:{originalSource:`{
  args: {
    variant: "ghost",
    children: "Button"
  },
  parameters: {
    ar: {
      children: "زر"
    }
  }
}`,...(R=(b=i.parameters)==null?void 0:b.docs)==null?void 0:R.source}}};var k,L,_;c.parameters={...c.parameters,docs:{...(k=c.parameters)==null?void 0:k.docs,source:{originalSource:`{
  args: {
    variant: "destructive",
    children: "حذف"
  },
  parameters: {
    ar: {
      children: "حذف"
    }
  }
}`,...(_=(L=c.parameters)==null?void 0:L.docs)==null?void 0:_.source}}};var O,E,G;l.parameters={...l.parameters,docs:{...(O=l.parameters)==null?void 0:O.docs,source:{originalSource:`{
  args: {
    variant: "link",
    children: "Button"
  },
  parameters: {
    ar: {
      children: "رابط"
    }
  }
}`,...(G=(E=l.parameters)==null?void 0:E.docs)==null?void 0:G.source}}};var N,w,A;d.parameters={...d.parameters,docs:{...(N=d.parameters)==null?void 0:N.docs,source:{originalSource:`{
  args: {
    disabled: true,
    children: "Button"
  },
  parameters: {
    ar: {
      children: "زر"
    }
  }
}`,...(A=(w=d.parameters)==null?void 0:w.docs)==null?void 0:A.source}}};var V,I,T;u.parameters={...u.parameters,docs:{...(V=u.parameters)==null?void 0:V.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    return <div className="flex items-center gap-3">\r
        <Button size="xs">{isRtl ? "صغير جداً" : "Extra Small"}</Button>\r
        <Button size="sm">{isRtl ? "صغير" : "Small"}</Button>\r
        <Button size="default">{isRtl ? "عادي" : "Default"}</Button>\r
        <Button size="lg">{isRtl ? "كبير" : "Large"}</Button>\r
      </div>;
  }
}`,...(T=(I=u.parameters)==null?void 0:I.docs)==null?void 0:T.source}}};var U,q,C;m.parameters={...m.parameters,docs:{...(U=m.parameters)==null?void 0:U.docs,source:{originalSource:`{
  render: (_, context) => {
    const isRtl = (context as any).globals?.direction === "rtl";
    const t = (en: string, ar: string) => isRtl ? ar : en;
    return <div className="flex flex-wrap gap-3">\r
        <Button variant="default">{t("Default", "افتراضي")}</Button>\r
        <Button variant="outline">{t("Outline", "محدد")}</Button>\r
        <Button variant="secondary">{t("Secondary", "ثانوي")}</Button>\r
        <Button variant="ghost">{t("Ghost", "شفاف")}</Button>\r
        <Button variant="destructive">{t("Destructive", "حذف")}</Button>\r
        <Button variant="link">{t("Link", "رابط")}</Button>\r
      </div>;
  }
}`,...(C=(q=m.parameters)==null?void 0:q.docs)==null?void 0:C.source}}};const X=["Default","Outline","Secondary","Ghost","Destructive","Link","Disabled","Sizes","AllVariants"];export{m as AllVariants,a as Default,c as Destructive,d as Disabled,i as Ghost,l as Link,s as Outline,o as Secondary,u as Sizes,X as __namedExportsOrder,W as default};
