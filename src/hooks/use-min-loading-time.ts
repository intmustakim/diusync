import { useState, useEffect } from 'react';

export function useMinLoadingTime(isLoading: boolean, minTime: number = 1000) {
  const [isMinTimePassed, setIsMinTimePassed] = useState(false);

  useEffect(() => {
    // Reset when component mounts
    setIsMinTimePassed(false);
    
    const timer = setTimeout(() => {
      setIsMinTimePassed(true);
    }, minTime);

    return () => clearTimeout(timer);
  }, [minTime]);

  return isLoading || !isMinTimePassed;
}
