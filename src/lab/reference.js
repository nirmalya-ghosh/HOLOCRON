function solve(array, k) {
  let best = Infinity;
  for (let left = 0; left < array.length; left++) {
    let sum = 0;
    for (let right = left; right < array.length; right++) {
      sum += array[right];
      if (sum >= k) best = Math.min(best, right - left + 1);
    }
  }
  return best === Infinity ? -1 : best;
}

