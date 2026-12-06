export const apiPort = Number(process.env.PLANNER_API_PORT ?? 4174);

if (!Number.isInteger(apiPort) || apiPort < 1 || apiPort > 65_535) {
  throw new Error('PLANNER_API_PORT должен быть целым числом от 1 до 65535.');
}
