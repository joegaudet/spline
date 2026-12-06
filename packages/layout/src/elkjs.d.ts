// elkjs has no types for its minified worker. In a worker scope the module answers messages; in
// another scope it exports `{ default: FakeWorker, Worker: FakeWorker }` (CommonJS).
declare module 'elkjs/lib/elk-worker.min.js' {
  const elk: unknown
  export default elk
}
