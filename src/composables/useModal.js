
import { ref, onMounted,onBeforeUnmount,watch } from "vue";
export const useModal = ()=>{
    const isOpen = ref(false)

    const openModal = ()=>{
        isOpen.value = true
    }
    const closeModal = ()=>{
        isOpen.value = false
    }
    const toggleModal = ()=>{
        isOpen.value = !isOpen.value
    }

    const onKeydown = (event)=>{
        if(event.key === 'Escape'){
            closeModal()
        }
    }
watch(isOpen, (open) => {
    if (open) {
        window.addEventListener('keydown', onKeydown)
    } else {
        window.removeEventListener('keydown', onKeydown)
    }
}, { immediate: true })

onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKeydown)
})

    return {
        isOpen,
        openModal,
        closeModal,
        toggleModal
    }
}