// pages/MyCertificates.js
import React, { useState, useEffect } from 'react';
import { certificateAPI } from '../services/api';
import { Award, Download, Eye, Calendar } from 'lucide-react';
import Card from '../components/UI/Card';
import Button from '../components/UI/Button';

const MyCertificates = () => {
    const [certificates, setCertificates] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchCertificates();
    }, []);

    const fetchCertificates = async () => {
        try {
            const response = await certificateAPI.getMyCertificates();
            setCertificates(response.data.data);
        } catch (error) {
            console.error('Error fetching certificates:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">My Certificates</h1>
                    <p className="text-gray-600 mt-2">
                        Your earned certificates and achievements
                    </p>
                </div>

                {certificates.length === 0 ? (
                    <Card className="text-center py-12">
                        <Award className="mx-auto h-16 w-16 text-gray-400" />
                        <h3 className="mt-4 text-lg font-medium text-gray-900">No certificates yet</h3>
                        <p className="mt-2 text-gray-600">
                            Complete courses to earn certificates and showcase your achievements.
                        </p>
                    </Card>
                ) : (
                    <div className="grid gap-6">
                        {certificates.map((certificate) => (
                            <Card key={certificate._id} className="p-6">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-4">
                                        <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                                            <Award className="h-6 w-6 text-green-600" />
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-gray-900">
                                                {certificate.course.title}
                                            </h3>
                                            <p className="text-sm text-gray-600">
                                                Certificate ID: {certificate.certificateId}
                                            </p>
                                            <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
                                                <span className="flex items-center">
                                                    <Calendar className="h-3 w-3 mr-1" />
                                                    Issued: {new Date(certificate.issuedDate).toLocaleDateString()}
                                                </span>
                                                <span>
                                                    Completion: {certificate.metadata.completionPercentage}%
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex space-x-2">
                                        <Button variant="outline" size="small">
                                            <Eye className="h-3 w-3 mr-1" />
                                            View
                                        </Button>
                                        <Button size="small">
                                            <Download className="h-3 w-3 mr-1" />
                                            Download
                                        </Button>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default MyCertificates;