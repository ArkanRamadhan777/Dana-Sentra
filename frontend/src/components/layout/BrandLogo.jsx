import React from 'react';

export const BrandLogo = ({ className = '', imageClassName = '' }) => {
  return (
    <span className={`inline-flex items-center justify-center overflow-hidden ${className}`}>
      <img
        src="/icons.svg"
        alt="Logo Dana Sentra"
        className={`h-full w-full object-contain ${imageClassName}`}
      />
    </span>
  );
};

export default BrandLogo;
