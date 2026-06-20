import { GoogleLogin } from '@react-oauth/google';
import { useNavigate } from 'react-router-dom';
import { googleLogin as googleLoginApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function GoogleSignInButton({ setError, setSubmitting }) {
  const navigate = useNavigate();
  const { login } = useAuth();

  if (!googleClientId) return null;

  return (
    <div className="google-signin-wrapper">
      <GoogleLogin
        onSuccess={async (credentialResponse) => {
          setError?.('');
          setSubmitting?.(true);
          try {
            const data = await googleLoginApi({ credential: credentialResponse.credential });
            login(data);
            navigate('/');
          } catch {
            setError?.('Google sign-in failed — please try again.');
          } finally {
            setSubmitting?.(false);
          }
        }}
        onError={() => {
          setError?.('Google sign-in was cancelled or failed.');
        }}
        theme="filled_black"
        size="large"
        shape="rectangular"
        text="continue_with"
      />
    </div>
  );
}
