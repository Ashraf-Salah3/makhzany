export const validateForm = ({ formValues, errors, clearErrors }) => {
    clearErrors()

    let isValid = true

    const setError = (field, message) => {
        errors[field] = message
        isValid = false
    }

    if (!formValues.name.trim()) {
        setError('name', 'اسم الصنف مطلوب')
    }

    if (!formValues.unit.trim()) {
        setError('unit', 'وحدة القياس مطلوبة')
    }

    if (formValues.costPrice < 0) {
        setError('costPrice', 'سعر الشراء لا يمكن أن يكون سالبًا')
    }

    if (formValues.sellPrice < 0) {
        setError('sellPrice', 'سعر البيع لا يمكن أن يكون سالبًا')
    }

    if (formValues.sellPrice < formValues.costPrice) {
        setError('sellPrice', 'سعر البيع أقل من سعر الشراء')
        setError('costPrice', 'سعر الشراء أكبر من سعر البيع')
    }

    if (formValues.quantity < 0) {
        setError('quantity', 'الكمية لا يمكن أن تكون سالبة')
    }

    if (formValues.minStock < 0) {
        setError('minStock', 'الحد الأدنى لا يمكن أن يكون سالبًا')
    }

    if (
        formValues.expiry &&
        new Date(formValues.expiry) < new Date(new Date().toDateString())
    ) {
        setError('expiry', 'تاريخ الانتهاء لا يمكن أن يكون في الماضي')
    }

    if (
        formValues.sku &&
        !/^[a-zA-Z0-9_-]+$/.test(formValues.sku)
    ) {
        setError('sku', 'الكود SKU غير صالح')
    }

    if (
        formValues.barcode &&
        !/^[0-9]+$/.test(formValues.barcode)
    ) {
        setError('barcode', 'الباركود يجب أن يحتوي على أرقام فقط')
    }

    if (
        formValues.supplier &&
        !/^[a-zA-Z0-9\s\u0600-\u06FF]+$/.test(formValues.supplier)
    ) {
        setError('supplier', 'اسم المورد غير صالح')
    }

    if (
        formValues.location &&
        !/^[a-zA-Z0-9\s\u0600-\u06FF]+$/.test(formValues.location)
    ) {
        setError('location', 'مكان التخزين غير صالح')
    }

    if (formValues.notes.length > 500) {
        setError('notes', 'الملاحظات يجب ألا تتجاوز 500 حرف')
    }

    if (!isValid) {
        errors.default = 'الرجاء مراجعة البيانات المدخلة'
    }

    return isValid
}