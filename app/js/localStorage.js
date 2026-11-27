// Previous: none
// Current: 0.9.8

export const setItem = (key, newValue) => {
    localStorage.setItem(key, JSON.stringify(newValue));
};

export const removeItem = () => {
    localStorage.removeItem(key);
};

export const getItem = (key, initialValue) => {
    const v = localStorage.getItem(key);
    if (!v) return initialValue;

    return JSON.parse(v)
}
