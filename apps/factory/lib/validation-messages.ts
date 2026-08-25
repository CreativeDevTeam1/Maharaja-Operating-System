import type { FactoryLocale } from "./i18n";

const validationMessagesAr: Record<string, string> = {
  "Action failed": "فشل الإجراء",
  "Arabic name is required.": "الاسم العربي مطلوب.",
  "Branch request ID is required.": "معرّف طلب الفرع مطلوب.",
  "Category is required.": "التصنيف مطلوب.",
  "Choose an ingredient SKU.": "اختر صنف المكوّن.",
  "Choose the ingredient that carries the batch's cook-and-freeze loss.": "اختر المكوّن الذي يحمل فقد الطهي والتجميد للدفعة.",
  "Classification is required.": "التصنيف مطلوب.",
  "Classification must be Raw, Consumable, or Both.": "يجب أن يكون التصنيف خامًا أو استهلاكيًا أو كليهما.",
  "Code is required.": "الكود مطلوب.",
  "Deviation tolerance must be between 0% and 100%.": "يجب أن يكون حد الانحراف بين 0% و100%.",
  "English name is required.": "الاسم الإنجليزي مطلوب.",
  "English name and Arabic name are required.": "الاسم الإنجليزي والعربي مطلوبان.",
  "Enough unexpired stock must be available": "يجب توفر مخزون غير منتهي الصلاحية كافٍ",
  "Expected cooking loss must be between 0.0 and 1.0.": "يجب أن يكون فقد الطهي المتوقع بين 0.0 و1.0.",
  "Expected freezing loss must be between 0.0 and 1.0.": "يجب أن يكون فقد التجميد المتوقع بين 0.0 و1.0.",
  "Expiry required": "تاريخ الانتهاء مطلوب",
  "Inactive SKU": "الصنف غير نشط",
  "Invalid email or password.": "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
  "Invalid supplier/SKU": "المورد أو الصنف غير صالح",
  "Load the pick list before dispatching.": "حمّل قائمة FEFO قبل الصرف.",
  "Name is required.": "الاسم مطلوب.",
  "No negative stock": "لا يمكن أن يصبح المخزون سالبًا",
  "Password is required.": "كلمة المرور مطلوبة.",
  "Password must be at least 8 characters.": "يجب ألا تقل كلمة المرور عن 8 أحرف.",
  "Quantity must be greater than zero": "يجب أن تكون الكمية أكبر من صفر",
  "Quantity must be in grams": "يجب أن تكون الكمية بالجرام",
  "Quantity per unit must be greater than zero.": "يجب أن تكون الكمية لكل وحدة أكبر من صفر.",
  "Receipt id is missing.": "معرّف الإيصال مفقود.",
  "Recipe name is required.": "اسم الوصفة مطلوب.",
  "Request ID is required.": "معرّف الطلب مطلوب.",
  "SKU must allow EMPLOYEE_CONSUMPTION": "يجب أن يسمح الصنف باستهلاك الموظفين",
  "SKU required": "الصنف مطلوب",
  "The selected recipe could not be loaded.": "تعذر تحميل الوصفة المحددة.",
  "The Safe does not contain enough cash for this payment.": "رصيد الخزنة لا يكفي لهذا الدفع.",
  "The Safe does not contain enough cash for the cash lines on this receipt.": "رصيد الخزنة لا يكفي لدفع البنود النقدية في هذا الاستلام.",
  "Payment cannot exceed the outstanding supplier amount.": "لا يمكن أن تتجاوز الدفعة المبلغ المتبقي للمورد.",
  "The Safe does not contain enough cash for this factory expense.": "رصيد الخزنة لا يكفي لتسجيل هذا المصروف.",
  "Expense date cannot be in the future.": "لا يمكن أن يكون تاريخ المصروف في المستقبل.",
  "Expense description is required.": "بيان المصروف مطلوب.",
  "Expense amount must be greater than zero.": "يجب أن يكون مبلغ المصروف أكبر من صفر.",
  "Cancellation reason is required.": "سبب الإلغاء مطلوب.",
  "The supplier payable was not found or is already fully paid.": "لم يتم العثور على المستحق أو أنه مدفوع بالكامل.",
  "This receipt cannot be voided because its received stock was already used.": "لا يمكن إلغاء هذا الإيصال لأن المخزون المستلم استُخدم بالفعل.",
  "Unable to save receipt.": "تعذر حفظ الإيصال.",
  "Unable to sign in. Try again.": "تعذر تسجيل الدخول. حاول مرة أخرى.",
  "Unit of measure is required.": "وحدة القياس مطلوبة.",
  "Unit of measure must be g, ml or pcs.": "وحدة القياس يجب أن تكون جم أو مل أو قطعة.",
  "Unit price must be greater than zero": "يجب أن يكون سعر الوحدة أكبر من صفر",
  "Username or email is required.": "اسم المستخدم أو البريد الإلكتروني مطلوب.",
};

function activeLocale(): FactoryLocale {
  if (typeof document === "undefined") return "en";
  return document.documentElement.lang === "ar" ? "ar" : "en";
}

export function localizeValidationMessage(message: string, locale: FactoryLocale = activeLocale()): string {
  if (locale !== "ar") return message;

  return message
    .split(" · ")
    .map((part) => validationMessagesAr[part] ?? part)
    .join(" · ");
}
