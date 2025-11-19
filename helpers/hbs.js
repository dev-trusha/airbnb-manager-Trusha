module.exports = {
    formatDate: (date) => {
        return new Date(date).toLocaleDateString();
    },
    add: (a, b) => {
        return a + b;
    },
    eq: (a, b) => {
        return a === b;
    }
};