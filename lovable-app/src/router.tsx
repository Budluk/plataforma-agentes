import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  // Retry brief connection drops ("Failed to fetch") instead of failing the page at once.
  const isNetwork = (e: unknown) => e instanceof TypeError && /fetch|network|load failed/i.test(e.message);
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: (n, e) => isNetwork(e) && n < 3, retryDelay: (n) => Math.min(1000 * 2 ** n, 5000) },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};
