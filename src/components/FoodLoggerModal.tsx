import React from 'react';
import { PremiumFoodLoggerView, PremiumFoodLoggerViewProps } from './PremiumFoodLoggerView';

export const FoodLoggerModal: React.FC<PremiumFoodLoggerViewProps> = (props) => {
  if (!props.isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Food Logger"
      className="fixed inset-0 z-50 flex flex-col bg-[#0c0c10] w-full h-[100dvh] overflow-hidden"
    >
      <PremiumFoodLoggerView {...props} />
    </div>
  );
};

export default FoodLoggerModal;
