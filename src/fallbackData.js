export const fallbackQuestions = {
  "kinematics_level1": {
    topic: "Kinematics 1D",
    questions: [
      {
        q: "A particle starts from rest with constant acceleration $a$. If it travels distance $x$ in the first $t$ seconds, what is the distance traveled in the next $t$ seconds?",
        options: ["$x$", "$2x$", "$3x$", "$4x$"],
        ans: "$3x$",
        explanation: "Using $S = ut + \\frac{1}{2}at^2$, $S_1 = \\frac{1}{2}at^2 = x$. In $2t$ seconds, total distance is $S_2 = \\frac{1}{2}a(2t)^2 = 4x$. Distance in next $t$ seconds = $4x - x = 3x$."
      }
    ]
  },
  "electrostatics_level1": {
    topic: "Gauss's Law",
    questions: [
      {
        q: "A charge $q$ is placed at the center of a cube. What is the electric flux passing through one face of the cube?",
        options: ["$\\frac{q}{\\epsilon_0}$", "$\\frac{q}{6\\epsilon_0}$", "$\\frac{q}{4\\epsilon_0}$", "$\\frac{q}{8\\epsilon_0}$"],
        ans: "$\\frac{q}{6\\epsilon_0}$",
        explanation: "By symmetry, the total flux $\\frac{q}{\\epsilon_0}$ is divided equally among the 6 identical faces."
      }
    ]
  }
};
