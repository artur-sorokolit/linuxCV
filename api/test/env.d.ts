declare namespace Cloudflare {
  interface Env {
    TEST_MIGRATIONS: D1Migration[];
  }
  interface GlobalProps {
    mainModule: typeof import('../src/index');
  }
}
