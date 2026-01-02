// components/Payment/RazorpayButton.jsx
import React, { useState } from 'react';
import { paymentAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Button from '../UI/Button';
import toast from 'react-hot-toast';

const RazorpayButton = ({ course, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const { user, refreshUser } = useAuth(); // Get user and refresh function

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePayment = async () => {
    setLoading(true);
    try {
      const isLoaded = await loadRazorpay();
      if (!isLoaded) {
        toast.error('Razorpay SDK failed to load');
        return;
      }

      // Create order
      const orderResponse = await paymentAPI.createOrder(course._id);
      const orderData = orderResponse.data;

      const options = {
        key: orderData.key || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        name: 'LearnHub',
        description: course.title,
        order_id: orderData.order.id,
        handler: async function (response) {
          try {
            console.log('🔄 Verifying payment...', response);
            
            // Verify payment
            const verifyResponse = await paymentAPI.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });
            
            console.log('✅ Payment verified:', verifyResponse.data);
            
            toast.success('Payment successful! You are now enrolled.');
            
            // CRITICAL: Refresh user data to get updated enrolled courses
            if (refreshUser) {
              console.log('🔄 Refreshing user data...');
              await refreshUser();
            } else {
              console.log('❌ refreshUser function not available');
            }
            
            // Call the success callback
            if (onSuccess) {
              console.log('🔄 Calling onSuccess callback...');
              onSuccess();
            }
            
          } catch (error) {
            console.error('❌ Payment verification failed:', error);
            toast.error(error.response?.data?.message || 'Payment verification failed');
          }
        },
        prefill: {
          name: user?.name || 'Student',
          email: user?.email || 'student@example.com',
        },
        theme: {
          color: '#0ea5e9'
        },
        modal: {
          ondismiss: function() {
            console.log('Payment modal closed');
            setLoading(false);
          }
        }
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
      
    } catch (error) {
      console.error('❌ Payment error:', error);
      toast.error(error.response?.data?.message || 'Failed to initiate payment');
      setLoading(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(price || 0);
  };

  return (
    <Button 
      onClick={handlePayment} 
      loading={loading}
      className="w-full"
    >
      {course.price === 0 ? 'Enroll for Free' : `Enroll for ${formatPrice(course.price)}`}
    </Button>
  );
};

export default RazorpayButton;