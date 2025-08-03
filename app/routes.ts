import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("session/:id", "routes/session.$id.tsx"),
] satisfies RouteConfig;
