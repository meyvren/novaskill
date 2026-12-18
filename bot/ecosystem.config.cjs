module.exports = {
  apps: [
    {
      name: "novaskill-email-bot",
      cwd: __dirname,
      script: "./index.mjs",
      node_args: "--env-file=.env",
      instances: 1,
      restart_delay: 5000,
    },
  ],
};
