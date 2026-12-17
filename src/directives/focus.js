export const vFocus = {
  mounted: (el, { value }) => {
    if (value !== false) el.focus();
  },
};
