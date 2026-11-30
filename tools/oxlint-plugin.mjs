const report = (context) => (node) => {
  context.report({ node, message: "Use an arrow function." })
}

export default {
  meta: { name: "papernova" },
  rules: {
    "arrow-functions": {
      create: (context) => ({
        FunctionDeclaration: report(context),
        FunctionExpression: report(context),
      }),
    },
  },
}
