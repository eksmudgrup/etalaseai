
import React, { useState, useCallback } from 'react';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { DescriptionInput } from './components/DescriptionInput';
import { ThemeInput } from './components/ThemeInput';
import { GenerateButton } from './components/GenerateButton';
import { LoadingIndicator } from './components/LoadingIndicator';
import { ResultsGrid } from './components/ResultsGrid';
import { Modal } from './components/Modal';
import { Footer } from './components/Footer';
import type { ImageFile } from './types';
import { generateDescription, generateImageVariation } from './services/geminiService';
import { IMAGE_VARIATION_STYLES } from './constants';

const App: React.FC = () => {
    const [imageFile, setImageFile] = useState<ImageFile | null>(null);
    const [productDescription, setProductDescription] = useState('');
    const [themeDescription, setThemeDescription] = useState('');
    const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);
    const [isGeneratingImages, setIsGeneratingImages] = useState(false);
    const [generatedImages, setGeneratedImages] = useState<string[]>([]);
    const [modalMessage, setModalMessage] = useState<string | null>(null);

    const handleImageChange = (file: File | null) => {
        if (file) {
            const previewUrl = URL.createObjectURL(file);
            setImageFile({ file, previewUrl });
            setGeneratedImages([]);
        } else {
            setImageFile(null);
        }
    };

    const handleGenerateDescription = useCallback(async () => {
        if (!imageFile) {
            setModalMessage('Mohon unggah foto produk terlebih dahulu.');
            return;
        }

        setIsGeneratingDescription(true);
        try {
            const description = await generateDescription(imageFile.file);
            setProductDescription(description);
        } catch (error) {
            console.error('Error generating description:', error);
            setModalMessage('Gagal membuat deskripsi. Mohon coba lagi.');
            setProductDescription('Terjadi kesalahan. Mohon coba lagi.');
        } finally {
            setIsGeneratingDescription(false);
        }
    }, [imageFile]);
    
    const handleGenerateImages = useCallback(async () => {
        if (!imageFile || !productDescription) {
            setModalMessage('Mohon unggah foto produk dan isi deskripsi produk.');
            return;
        }

        setIsGeneratingImages(true);
        setGeneratedImages([]);

        try {
            const imagePromises = IMAGE_VARIATION_STYLES.map(style =>
                generateImageVariation(imageFile.file, productDescription, themeDescription, style)
            );
            
            const results = await Promise.allSettled(imagePromises);
            
            const successfulImages = results
                .filter(result => result.status === 'fulfilled' && result.value)
                .map(result => (result as PromiseFulfilledResult<string>).value);

            if (successfulImages.length === 0) {
                 throw new Error("All image generation requests failed.");
            }

            setGeneratedImages(successfulImages);

        } catch (error) {
            console.error('Error generating images:', error);
            setModalMessage('Terjadi kesalahan saat meng-generate gambar. Mohon coba lagi.');
        } finally {
            setIsGeneratingImages(false);
        }
    }, [imageFile, productDescription, themeDescription]);

    return (
        <div className="bg-yellow-50 min-h-screen p-4 sm:p-8">
            <div className="max-w-5xl mx-auto bg-white rounded-xl shadow-2xl p-6 sm:p-10">
                <Header />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <ImageUploader imageFile={imageFile} onImageChange={handleImageChange} />
                    <div className="flex flex-col gap-4">
                        <DescriptionInput 
                            value={productDescription}
                            onChange={e => setProductDescription(e.target.value)}
                            onGenerate={handleGenerateDescription}
                            isLoading={isGeneratingDescription}
                        />
                        <ThemeInput
                            value={themeDescription}
                            onChange={e => setThemeDescription(e.target.value)}
                        />
                    </div>
                </div>

                <GenerateButton onClick={handleGenerateImages} isLoading={isGeneratingImages} />

                {isGeneratingImages && <LoadingIndicator />}

                <ResultsGrid images={generatedImages} />

            </div>
            <Footer />
            <Modal message={modalMessage} onClose={() => setModalMessage(null)} />
        </div>
    );
};

export default App;
