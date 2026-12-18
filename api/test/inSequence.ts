export const inSequence = <Result>(
  times: number,
  step: (index: number) => Promise<Result>
): Promise<Result[]> =>
  Array.from({ length: times }, (_, index) => index).reduce<Promise<Result[]>>(
    async (done, index) => [...(await done), await step(index)],
    Promise.resolve([])
  );
