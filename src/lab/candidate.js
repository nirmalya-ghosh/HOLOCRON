function solve(array, k) {
  let left = 0, sum = 0, best = Infinity;
  for (let right = 0; right < array.length; right++) {
    sum += array[right];
    while (sum >= k && left <= right) {
      best = Math.min(best, right - left + 1);
      sum -= array[left++];
    }
  }
  return best === Infinity ? -1 : best;
}

