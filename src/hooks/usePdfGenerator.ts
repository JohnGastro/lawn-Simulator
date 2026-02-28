import { useRef, useCallback } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export const usePdfGenerator = () => {
    const componentRef = useRef<HTMLDivElement>(null);

    const generatePdf = useCallback(async (fileName: string = 'mortgage-plan.pdf') => {
        if (!componentRef.current) {
            alert('PDF生成に失敗しました: 要素が見つかりません');
            return;
        }

        try {
            // 一時的に要素を表示可能な位置に移動
            const originalStyle = {
                position: componentRef.current.style.position,
                left: componentRef.current.style.left,
                top: componentRef.current.style.top,
                zIndex: componentRef.current.style.zIndex,
            };

            // 画面外だがキャプチャ可能な位置に配置
            componentRef.current.style.position = 'absolute';
            componentRef.current.style.left = '0px';
            componentRef.current.style.top = '0px';
            componentRef.current.style.zIndex = '-1';

            // フォント読み込み待ち
            await new Promise(resolve => setTimeout(resolve, 100));

            // 1ページ目と2ページ目の要素を取得
            const page1Element = componentRef.current.querySelector('[data-page="1"]') as HTMLElement;
            const page2Element = componentRef.current.querySelector('[data-page="2"]') as HTMLElement;

            if (!page1Element || !page2Element) {
                throw new Error('PDFページ要素が見つかりません');
            }

            const pdf = new jsPDF({
                orientation: 'landscape', // A4横向き
                unit: 'mm',
                format: 'a4',
            });

            const pdfWidth = 297; // A4横向きの幅 (mm)
            const pdfHeight = 210; // A4横向きの高さ (mm)

            // 1ページ目をキャプチャ
            const canvas1 = await html2canvas(page1Element, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff',
                allowTaint: false,
                removeContainer: false,
                imageTimeout: 15000,
                width: page1Element.scrollWidth,
                height: page1Element.scrollHeight,
            });

            const imgData1 = canvas1.toDataURL('image/png');
            // キャンバスのアスペクト比を計算
            const imgAspectRatio1 = canvas1.height / canvas1.width;
            const pdfAspectRatio = pdfHeight / pdfWidth;
            
            // アスペクト比を保持しながらPDFページに収める
            let imgWidth1 = pdfWidth;
            let imgHeight1 = pdfWidth * imgAspectRatio1;
            
            // 高さがページを超える場合は、高さに合わせて幅を調整
            if (imgHeight1 > pdfHeight) {
                imgHeight1 = pdfHeight;
                imgWidth1 = pdfHeight / imgAspectRatio1;
            }
            
            // 中央に配置
            const xOffset1 = (pdfWidth - imgWidth1) / 2;
            const yOffset1 = (pdfHeight - imgHeight1) / 2;
            
            pdf.addImage(imgData1, 'PNG', xOffset1, yOffset1, imgWidth1, imgHeight1);

            // 2ページ目を追加
            pdf.addPage();

            // 2ページ目をキャプチャ
            const canvas2 = await html2canvas(page2Element, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff',
                allowTaint: false,
                removeContainer: false,
                imageTimeout: 15000,
                width: page2Element.scrollWidth,
                height: page2Element.scrollHeight,
            });

            const imgData2 = canvas2.toDataURL('image/png');
            // キャンバスのアスペクト比を計算
            const imgAspectRatio2 = canvas2.height / canvas2.width;
            
            // アスペクト比を保持しながらPDFページに収める
            let imgWidth2 = pdfWidth;
            let imgHeight2 = pdfWidth * imgAspectRatio2;
            
            // 高さがページを超える場合は、高さに合わせて幅を調整
            if (imgHeight2 > pdfHeight) {
                imgHeight2 = pdfHeight;
                imgWidth2 = pdfHeight / imgAspectRatio2;
            }
            
            // 中央に配置
            const xOffset2 = (pdfWidth - imgWidth2) / 2;
            const yOffset2 = (pdfHeight - imgHeight2) / 2;
            
            pdf.addImage(imgData2, 'PNG', xOffset2, yOffset2, imgWidth2, imgHeight2);

            // 元のスタイルに戻す
            componentRef.current.style.position = originalStyle.position;
            componentRef.current.style.left = originalStyle.left;
            componentRef.current.style.top = originalStyle.top;
            componentRef.current.style.zIndex = originalStyle.zIndex;

            pdf.save(fileName);
        } catch (error) {
            console.error('PDF generation failed', error);
            const errorMessage = error instanceof Error ? error.message : String(error);
            alert(`PDF生成に失敗しました: ${errorMessage}`);
            
            // エラー時も元のスタイルに戻す
            if (componentRef.current) {
                componentRef.current.style.position = 'fixed';
                componentRef.current.style.left = '-9999px';
                componentRef.current.style.top = '0px';
                componentRef.current.style.zIndex = '';
            }
        }
    }, []);

    return { componentRef, generatePdf };
};
