import { reactive, toRefs } from "vue";
const state = reactive({
  isOpen: false,
  mode: "out",
  initialValues: {},
});

export const useMoveModal = () => {
  const openMove = (mode = "out", items = []) => {
    state.mode = mode;
    state.initialValues = { items };
    state.isOpen = true;
  };

  return { ...toRefs(state), openMove };
};
