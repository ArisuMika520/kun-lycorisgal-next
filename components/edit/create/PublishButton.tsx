'use client'

import { useState } from 'react'
import {
  Button,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader
} from '@heroui/react'
import localforage from 'localforage'
import { clearGameCGFiles } from './persistGameCG'
import { useCreatePatchStore } from '~/store/editStore'
import toast from 'react-hot-toast'
import { getKunFetchErrorMessage, kunFetchFormData } from '~/utils/kunFetch'
import { kunErrorHandler } from '~/utils/kunErrorHandler'
import { patchCreateSchema } from '~/validations/edit'
import { useRouter } from '@bprogress/next'
import { fetchVndbDuplicates } from '../components/vndbDuplicate'
import { VndbDuplicateList } from '../components/VndbDuplicateNotice'
import type { Dispatch, SetStateAction } from 'react'
import type { CreatePatchRequestData } from '~/store/editStore'

interface Props {
  setErrors: Dispatch<
    SetStateAction<Partial<Record<keyof CreatePatchRequestData, string>>>
  >
}

export const PublishButton = ({ setErrors }: Props) => {
  const router = useRouter()
  const { data, resetData } = useCreatePatchStore()

  const [creating, setCreating] = useState(false)
  // 发布前查到的同 VNDB ID 条目；非空时弹窗让发布者确认是否仍要发布
  const [duplicates, setDuplicates] = useState<VndbDuplicatePatch[]>([])

  /**
   * 发布前检查 VNDB ID 是否已被其他条目使用。
   * VNDB ID 允许重复，这一步只是提醒；查询失败时跳过提醒，不阻止发布。
   * 返回 true 表示需要先让发布者确认。
   */
  const needsDuplicateConfirm = async () => {
    try {
      const found = await fetchVndbDuplicates(data.vndbId)
      if (found.length) {
        setDuplicates(found)
        return true
      }
    } catch (error) {
      console.error('VNDB ID 查重失败:', error)
      toast('VNDB ID 查重失败，已跳过重复提醒')
    }
    return false
  }

  const handleSubmit = async (skipDuplicateCheck = false) => {
    const localeBannerBlob: Blob | null =
      await localforage.getItem('kun-patch-banner')
    if (!localeBannerBlob) {
      toast.error('未检测到预览图片')
      return
    }

    const result = patchCreateSchema.safeParse({
      ...data,
      banner: localeBannerBlob,
      alias: JSON.stringify(data.alias),
      tag: JSON.stringify(data.tag),
      gameLinks: JSON.stringify(data.gameLink),
      developers: JSON.stringify(data.developers),
      gameCGUrls: JSON.stringify(
        data.gameCG.filter((i) => typeof i === 'string')
      )
    })
    if (!result.success) {
      const newErrors: Partial<Record<keyof CreatePatchRequestData, string>> =
        {}
      result.error.errors.forEach((err) => {
        if (err.path.length) {
          newErrors[err.path[0] as keyof CreatePatchRequestData] = err.message
          toast.error(err.message)
        }
      })
      setErrors(newErrors)
      return
    } else {
      setErrors({})
    }

    const formDataToSend = new FormData()
    formDataToSend.append('banner', localeBannerBlob!)
    formDataToSend.append('name', data.name)
    formDataToSend.append('vndbId', data.vndbId)
    formDataToSend.append('dlsiteId', data.dlsiteId)
    formDataToSend.append('introduction', data.introduction)
    formDataToSend.append('alias', JSON.stringify(data.alias))
    formDataToSend.append('tag', JSON.stringify(data.tag))
    formDataToSend.append('released', data.released)
    formDataToSend.append('contentLimit', data.contentLimit)

    const cgFiles: File[] = []
    const cgUrls: string[] = []

    data.gameCG.forEach((item) => {
      if (typeof item === 'string') {
        cgUrls.push(item)
      } else {
        cgFiles.push(item.file)
      }
    })

    cgFiles.forEach((file) => {
      formDataToSend.append('gameCGFiles', file)
    })
    formDataToSend.append('gameCGUrls', JSON.stringify(cgUrls))
    formDataToSend.append('gameLinks', JSON.stringify(data.gameLink))
    formDataToSend.append('developers', JSON.stringify(data.developers))

    setCreating(true)

    try {
      if (!skipDuplicateCheck && (await needsDuplicateConfirm())) {
        return
      }

      toast('正在发布中 ... 这可能需要 10s 左右的时间, 这取决于您的网络环境')
      const res = await kunFetchFormData<
        KunResponse<{
          uniqueId: string
        }>
      >('/api/edit', formDataToSend)
      kunErrorHandler(res, async (value) => {
        for (const item of data.gameCG) {
          if (typeof item !== 'string') URL.revokeObjectURL(item.preview)
        }
        resetData()
        await localforage.removeItem('kun-patch-banner')
        await clearGameCGFiles()
        router.push(`/${value.uniqueId}`)
      })
      toast.success('发布完成, 正在为您跳转到资源介绍页面')
    } catch (error) {
      console.error('发布游戏失败:', error)
      toast.error(getKunFetchErrorMessage(error) ?? '发布失败，请稍后重试')
    } finally {
      setCreating(false)
    }
  }

  return (
    <>
      <Button
        color="primary"
        onPress={() => {
          void handleSubmit()
        }}
        className="w-full mt-4"
        isDisabled={creating}
        isLoading={creating}
      >
        提交
      </Button>

      <Modal
        isOpen={duplicates.length > 0}
        onClose={() => setDuplicates([])}
        placement="center"
      >
        <ModalContent>
          <ModalHeader className="flex flex-col gap-1">
            该 VNDB ID 已有游戏发布过
          </ModalHeader>
          <ModalBody>
            <p>以下 {duplicates.length} 个游戏使用了相同的 VNDB ID：</p>
            <VndbDuplicateList patches={duplicates} />
            <p className="text-sm text-default-500">
              VNDB ID
              允许重复。如果确认不是重复发布（例如同一作品的不同版本），可以继续发布。
            </p>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={() => setDuplicates([])}>
              返回修改
            </Button>
            <Button
              color="warning"
              onPress={() => {
                setDuplicates([])
                void handleSubmit(true)
              }}
            >
              仍然发布
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  )
}
