import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface SignedUrlResult {
  originalPath: string;
  signedUrl: string | null;
  error?: string;
}

/**
 * Hook to generate signed URLs for private storage bucket files
 * Signed URLs expire after 1 hour (3600 seconds) for security
 */
export function useSignedUrls(bucket: string, paths: string[]) {
  const [signedUrls, setSignedUrls] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateUrls = useCallback(async () => {
    if (!paths || paths.length === 0) {
      setSignedUrls(new Map());
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const urlMap = new Map<string, string>();
      
      // Generate signed URLs with 1-hour expiration
      const results = await Promise.all(
        paths.map(async (path): Promise<SignedUrlResult> => {
          // Skip if path looks like a full URL (legacy data)
          if (path.startsWith('http://') || path.startsWith('https://')) {
            return { originalPath: path, signedUrl: path };
          }

          const { data, error } = await supabase.storage
            .from(bucket)
            .createSignedUrl(path, 3600); // 1 hour expiration

          if (error) {
            console.error(`Error generating signed URL for ${path}:`, error);
            return { originalPath: path, signedUrl: null, error: error.message };
          }

          return { originalPath: path, signedUrl: data.signedUrl };
        })
      );

      results.forEach((result) => {
        if (result.signedUrl) {
          urlMap.set(result.originalPath, result.signedUrl);
        }
      });

      setSignedUrls(urlMap);
    } catch (err) {
      console.error('Error generating signed URLs:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate signed URLs');
    } finally {
      setLoading(false);
    }
  }, [bucket, JSON.stringify(paths)]);

  useEffect(() => {
    generateUrls();
  }, [generateUrls]);

  // Get a signed URL for a specific path
  const getSignedUrl = useCallback((path: string): string | undefined => {
    // Handle legacy full URLs
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    return signedUrls.get(path);
  }, [signedUrls]);

  // Refresh all signed URLs (useful before they expire)
  const refreshUrls = useCallback(() => {
    generateUrls();
  }, [generateUrls]);

  return {
    signedUrls,
    loading,
    error,
    getSignedUrl,
    refreshUrls,
  };
}

/**
 * Generate a single signed URL - useful for one-off needs
 */
export async function generateSignedUrl(
  bucket: string, 
  path: string, 
  expiresIn: number = 3600
): Promise<string | null> {
  // Handle legacy full URLs
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresIn);

  if (error) {
    console.error(`Error generating signed URL for ${path}:`, error);
    return null;
  }

  return data.signedUrl;
}
