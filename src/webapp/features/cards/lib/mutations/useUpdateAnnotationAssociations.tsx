import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateAnnotationAssociations } from '../dal';
import { cardKeys } from '../cardKeys';
import { tagKeys } from '@/features/tags/lib/tagKeys';
import { collectionKeys } from '@/features/collections/lib/collectionKeys';
import { feedKeys } from '@/features/feeds/lib/feedKeys';
import { sembleKeys } from '@/features/semble/lib/sembleKeys';
import { connectionKeys } from '@/features/connections/lib/connectionKeys';
import { profileKeys } from '@/features/profile/lib/profileKeys';
import { notifications } from '@mantine/notifications';
import { BsCheck, BsExclamation } from 'react-icons/bs';

export default function useUpdateAnnotationAssociations() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (updatedAnnotation: {
      cardId: string;
      note?: string;
      addToCollectionIds?: string[];
      removeFromCollectionIds?: string[];
      viaCardId?: string;
      notificationId?: string;
    }) => {
      return updateAnnotationAssociations({
        cardId: updatedAnnotation.cardId,
        note: updatedAnnotation.note,
        addToCollectionIds: updatedAnnotation.addToCollectionIds,
        removeFromCollectionIds: updatedAnnotation.removeFromCollectionIds,
        viaCardId: updatedAnnotation.viaCardId,
      });
    },

    onSuccess: (_data, variables) => {
      if (variables.notificationId) {
        notifications.update({
          id: variables.notificationId,
          color: 'green',
          title: 'Success!',
          message: 'Annotation updated',
          position: 'top-center',
          loading: false,
          autoClose: 2000,
          icon: <BsCheck />,
        });
      }

      queryClient.invalidateQueries({ queryKey: cardKeys.all() });
      queryClient.invalidateQueries({ queryKey: feedKeys.all() });
      queryClient.invalidateQueries({ queryKey: sembleKeys.all() });
      queryClient.invalidateQueries({ queryKey: connectionKeys.all() });
      queryClient.invalidateQueries({ queryKey: profileKeys.all() });
      queryClient.invalidateQueries({ queryKey: collectionKeys.all() });
      // Tagged collections carry a card count
      queryClient.invalidateQueries({ queryKey: tagKeys.all() });

      variables.addToCollectionIds?.forEach((id) => {
        queryClient.invalidateQueries({
          queryKey: collectionKeys.collection(id),
        });
      });

      variables.removeFromCollectionIds?.forEach((id) => {
        queryClient.invalidateQueries({
          queryKey: collectionKeys.collection(id),
        });
      });
    },

    onError: (_error, variables) => {
      if (variables.notificationId) {
        notifications.update({
          id: variables.notificationId,
          color: 'red',
          title: 'Error',
          message: 'Could not update annotation',
          position: 'top-center',
          loading: false,
          autoClose: false,
          withCloseButton: true,
          icon: <BsExclamation />,
        });
      }
    },
  });

  return mutation;
}
