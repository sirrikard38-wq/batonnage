import { Redirect } from 'expo-router';
import React from 'react';

// Nepoznata adresa (npr. kad se web inačica otvori unutar pregleda) vodi na početak.
export default function NotFound() {
  return <Redirect href="/" />;
}
